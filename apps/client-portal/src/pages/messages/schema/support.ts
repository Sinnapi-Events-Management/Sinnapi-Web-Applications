import { CONTACT } from '@sinnapi/utils/constants';
import { APP } from '@/lib/config';

/**
 * The words and links around the client's support chat (user's choices,
 * 2026-12-20). Pure data, so the help panel, the first-message pane and any
 * later screen say the same thing.
 */

/** The promise shown under "Sinnapi support". */
export const REPLY_PROMISE = 'We usually reply within a few hours.';

export type SupportTopic = { key: string; label: string; starter: string };

/**
 * Tapping a topic starts the client's message for them; they finish the
 * sentence. Plain words, the way people would say it on WhatsApp.
 */
export const SUPPORT_TOPICS: SupportTopic[] = [
  { key: 'payment', label: 'Payment', starter: 'I need help with a payment: ' },
  { key: 'booking', label: 'Booking', starter: 'I need help with a booking: ' },
  { key: 'refund', label: 'Refund', starter: 'I would like to ask about a refund: ' },
  { key: 'account', label: 'My account', starter: 'I need help with my account: ' },
];

export type SupportContact = {
  key: 'whatsapp' | 'call' | 'email' | 'faq';
  label: string;
  detail: string;
  href: string;
  /** Opens in a new tab (web links); tel:/mailto: hand off to the device. */
  external: boolean;
};

const digits = (phone: string) => phone.replace(/\D/g, '');

/** Other ways to reach Sinnapi, from the shared `CONTACT` details. */
export const SUPPORT_CONTACTS: SupportContact[] = [
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    detail: CONTACT.whatsapp,
    href: `https://wa.me/${digits(CONTACT.whatsapp)}`,
    external: true,
  },
  {
    key: 'call',
    label: 'Call us',
    detail: CONTACT.phone,
    href: `tel:+${digits(CONTACT.phone)}`,
    external: false,
  },
  {
    key: 'email',
    label: 'Email',
    detail: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
    external: false,
  },
  {
    key: 'faq',
    label: 'Questions and answers',
    detail: 'Quick answers on the Sinnapi website',
    href: `${APP.publicUrl.replace(/\/$/, '')}/faq`,
    external: true,
  },
];
