// Email content for the public contact form. Transport, brand palette and the
// shared branded shell live in `_shared/emailTemplate.ts`; this module only
// builds the two messages so the handler stays focused on validation.
import {
  APP_NAME,
  PUBLIC_SITE_URL,
  emailButton,
  emailDataTable,
  emailLayout,
  emailPanel,
  emailParagraph,
  emailText,
  escapeHtml,
  type EmailMessage,
} from '../_shared/emailTemplate.ts';

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  inquiryType: string;
  message: string;
  sourcePage: string | null;
}

/** HTML-escapes and keeps the visitor's line breaks. */
const multiline = (s: string) => escapeHtml(s).replace(/\r?\n/g, '<br>');

// ── Team copy ─────────────────────────────────────────────────────────────
/** To SUPPORT_MESSAGES_INBOX. Replying goes straight to the visitor. */
export function teamEnquiryEmail(to: string[], e: Enquiry): EmailMessage {
  const rows = [
    { label: 'Name', value: e.name },
    { label: 'Email', value: e.email },
    ...(e.phone ? [{ label: 'Phone', value: e.phone }] : []),
    { label: 'Topic', value: e.inquiryType },
    ...(e.sourcePage ? [{ label: 'Sent from', value: e.sourcePage }] : []),
    { label: 'Reference', value: e.id },
  ];

  const text = emailText([
    `New message from the ${APP_NAME} website contact form.`,
    '',
    ...rows.map((r) => `  ${r.label}: ${r.value}`),
    '',
    'Message:',
    e.message,
    '',
    'Reply to this email to answer them directly.',
  ]);

  const html = emailLayout({
    heading: `New enquiry: ${e.inquiryType}`,
    preheader: `${e.name} wrote via the website contact form.`,
    body: [
      emailParagraph(`New message from the ${escapeHtml(APP_NAME)} website contact form.`),
      emailDataTable(rows),
      emailPanel({ tone: 'info', title: 'Message', body: multiline(e.message) }),
      emailParagraph('Reply to this email to answer them directly.'),
    ].join('\n'),
  });

  return {
    to,
    subject: `Website enquiry · ${e.inquiryType} · ${e.name}`,
    text,
    html,
    replyTo: e.email,
  };
}

// ── Visitor receipt ───────────────────────────────────────────────────────
export function visitorReceiptEmail(e: Enquiry): EmailMessage {
  const firstName = e.name.split(/\s+/)[0] || e.name;

  const text = emailText([
    `Hello ${firstName},`,
    '',
    `Thanks for contacting ${APP_NAME}. We've received your message about "${e.inquiryType}" and someone from our team will reply to this email address.`,
    '',
    'Your message:',
    e.message,
    '',
    `While you wait, you can browse verified vendors: ${PUBLIC_SITE_URL}/vendors`,
  ]);

  const html = emailLayout({
    heading: 'We got your message',
    preheader: `Thanks for contacting ${APP_NAME} — we'll reply by email.`,
    body: [
      emailParagraph(`Hello <strong>${escapeHtml(firstName)}</strong>,`),
      emailParagraph(
        `Thanks for contacting ${escapeHtml(APP_NAME)}. We've received your message about ` +
          `<strong>${escapeHtml(e.inquiryType)}</strong> and someone from our team will reply to this email address.`,
      ),
      emailPanel({ tone: 'info', title: 'Your message', body: multiline(e.message) }),
      emailButton(`${PUBLIC_SITE_URL}/vendors`, 'Browse verified vendors'),
    ].join('\n'),
  });

  return {
    to: e.email,
    subject: `We've received your message — ${APP_NAME}`,
    text,
    html,
  };
}
