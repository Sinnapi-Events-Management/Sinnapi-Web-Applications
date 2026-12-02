// Public website contact form → Sinnapi's team inbox.
//
// Before this function the form at /contact resolved a 900ms timer and sent
// nothing: every enquiry was dropped. Now a submission is
//   1. challenged — the Turnstile token is redeemed before anything else
//      (same contract as vendor-application; TURNSTILE_SECRET);
//   2. validated against the same rules as the browser's zod schema;
//   3. rate-limited per address (MAX_PER_HOUR in the last hour → 429);
//   4. stored in `contact_enquiries` (migration 20261202000002), so a lead
//      survives an email outage;
//   5. emailed to SUPPORT_MESSAGES_INBOX with Reply-To = the visitor, and a
//      short receipt is emailed to the visitor.
//
// Email failures never fail the request: the row is the record, and
// `email_sent = false` marks the ones the team still has to look at. An unset
// inbox is logged loudly, exactly like vendor-application.
//
// Public endpoint: verify_jwt = false in config.toml (anonymous visitors).
import { handler, json } from '../_shared/http.ts';
import { adminClient, HttpError } from '../_shared/supabase.ts';
import { parseRecipients, sendEmail } from '../_shared/email.ts';
import { requireCaptcha } from '../_shared/turnstile.ts';
import { isE164, normalisePhone } from '../_shared/whatsapp.ts';
import { teamEnquiryEmail, visitorReceiptEmail, type Enquiry } from './emails.ts';

/** Mirrors `INQUIRY_TYPES` in apps/web-public/.../contactForm/data/inquiryTypes.ts. */
const INQUIRY_TYPES = [
  'General enquiry',
  'Booking support',
  'Become a vendor',
  'Partnerships',
  'Press & media',
];

const MAX_PER_HOUR = 5;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

type Body = {
  name?: string;
  email?: string;
  phone?: string;
  inquiryType?: string;
  message?: string;
  sourcePage?: string;
  captchaToken?: string;
};

const clean = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

function invalid(field: string): never {
  throw new HttpError(400, `invalid_${field}`);
}

Deno.serve(
  handler(async (request) => {
    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed');

    const b = (await request.json().catch(() => null)) as Body | null;
    if (!b) throw new HttpError(400, 'invalid_json');

    // Before validation: field errors are for verified humans only.
    await requireCaptcha(request, b.captchaToken);

    const name = clean(b.name, 120);
    const email = clean(b.email, 254).toLowerCase();
    const inquiryType = clean(b.inquiryType, 60);
    const message = clean(b.message, 5000);
    const rawPhone = clean(b.phone, 32);
    const phone = rawPhone ? normalisePhone(rawPhone) : null;
    // Only the path: never trust a caller-supplied origin as a link target.
    const sourcePage = clean(b.sourcePage, 300).replace(/^https?:\/\/[^/]+/i, '') || null;

    if (name.length < 2) invalid('name');
    if (!EMAIL_RE.test(email)) invalid('email');
    if (!INQUIRY_TYPES.includes(inquiryType)) invalid('inquiryType');
    if (message.length < 10) invalid('message');
    if (rawPhone && (!phone || !isE164(phone))) invalid('phone');

    const db = adminClient();

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countErr } = await db
      .from('contact_enquiries')
      .select('id', { count: 'exact', head: true })
      .eq('email', email) // stored lowercased, so exact match
      .gte('created_at', since);
    if (countErr) throw new HttpError(500, 'lookup_failed');
    if ((count ?? 0) >= MAX_PER_HOUR) throw new HttpError(429, 'too_many_requests');

    const { data: row, error: insertErr } = await db
      .from('contact_enquiries')
      .insert({
        name,
        email,
        phone,
        inquiry_type: inquiryType,
        message,
        source_page: sourcePage,
        user_agent: (request.headers.get('user-agent') ?? '').slice(0, 400) || null,
      })
      .select('id')
      .single();
    if (insertErr || !row) {
      console.error(
        JSON.stringify({ level: 'error', message: 'insert_failed', detail: insertErr?.message }),
      );
      throw new HttpError(500, 'insert_failed');
    }

    const enquiry: Enquiry = { id: row.id, name, email, phone, inquiryType, message, sourcePage };
    const inbox = parseRecipients(Deno.env.get('SUPPORT_MESSAGES_INBOX'));

    const [teamResult, receiptResult] = await Promise.all([
      inbox.length > 0
        ? sendEmail(teamEnquiryEmail(inbox, enquiry))
        : Promise.resolve({ sent: false, error: 'support_inbox_not_configured' }),
      sendEmail(visitorReceiptEmail(enquiry)),
    ]);

    if (teamResult.sent) {
      await db.from('contact_enquiries').update({ email_sent: true }).eq('id', row.id);
    } else {
      // The lead is stored; say loudly that nobody was told about it.
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'contact_enquiry_not_emailed',
          detail: teamResult.error ?? 'unknown',
          enquiryId: row.id,
          recipients: inbox.length,
        }),
      );
    }

    return json(request, { id: row.id, receiptSent: receiptResult.sent }, 201);
  }),
);
