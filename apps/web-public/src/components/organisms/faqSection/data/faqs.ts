import { FEATURES } from '@sinnapi/utils/constants';
import type { Faq, FaqAudience, FaqGroup } from '../types';

// Shared FAQ content, surfaced on home, how-it-works, contact and pricing via
// the shared FaqSection. Split by who is asking, so a client never has to read
// past billing questions and a vendor lands straight on them. Single source of
// truth so the answers never drift between pages.

const CLIENT_FAQS: Faq[] = [
  {
    question: 'Does it cost anything to browse and search vendors?',
    // "Chat" follows the shared messaging switch (off as of 2026-12-02).
    answer: FEATURES.clientVendorMessaging
      ? 'No. Browsing vendors, viewing portfolios, and searching by category or region is completely free. You only need an account when you want to chat, request a quotation, or make a booking.'
      : 'No. Browsing vendors, viewing portfolios, and searching by category or region is completely free. You only need an account when you want to request a quotation or make a booking.',
  },
  {
    question: 'How does Sinnapi make sure vendors are genuine?',
    answer:
      'Every vendor goes through an approval workflow before they appear publicly — application review, due-diligence checks, and a signed MOU. Providers who do not pass are never listed.',
  },
  {
    question: 'What is Sinnapi Escrow and why would I use it?',
    answer:
      'Escrow lets you pay Sinnapi instead of the vendor up front. We hold the full amount securely and only release it once you confirm the service was delivered as promised — protecting you from no-shows and disputes.',
  },
  {
    question: 'Can I pay the vendor directly instead?',
    answer:
      'Yes. You can always choose to pay a vendor directly. Escrow is simply there for extra peace of mind, especially with vendors you are working with for the first time.',
  },
  {
    // Moved from the old standalone /faq list. Phone only — email is never
    // disclosed — and only once the engagement is live (accepted quote, or a
    // booking the vendor has taken on).
    question: "Why can't I see a vendor's phone number?",
    answer:
      'To keep bookings safe, contact details are never shown on public listings. Once you accept a vendor’s quotation, or they confirm your booking, you can both see each other’s phone number in your dashboard.',
  },
  {
    question: 'Can I manage more than one event at a time?',
    answer: FEATURES.clientVendorMessaging
      ? 'Absolutely. Clients and professional event planners can run multiple events at once, tracking bookings, messages, and payments for each from a single dashboard.'
      : 'Absolutely. Clients and professional event planners can run multiple events at once, tracking bookings and payments for each from a single dashboard.',
  },
  {
    question: 'Which areas does Sinnapi cover?',
    answer:
      'We serve Kampala and all regions of Uganda, with growing coverage across East Africa and beyond.',
  },
];

const VENDOR_FAQS: Faq[] = [
  {
    question: 'I am a vendor — how long does approval take and what does it cost?',
    answer:
      'After you apply, we review your details and complete due diligence before you sign the vendor MOU. Once approved, you get a 30-day free trial, after which you choose a Starter, Professional, or Elite subscription.',
  },
  {
    question: 'How does the 30-day free trial work?',
    answer:
      'Once your vendor application is approved, you get 30 days to use your chosen plan free. We do not take payment upfront — you only start paying if you decide to continue after the trial.',
  },
  {
    question: 'What is the difference between monthly and annual billing?',
    answer:
      'Both give you the exact same features. Annual billing is charged once a year at a discounted monthly rate, so you save compared with paying month to month. You can switch billing cycle at any time.',
  },
  {
    question: 'Can I change or cancel my plan later?',
    answer:
      'Yes. You can upgrade, downgrade, or cancel whenever you like from your vendor dashboard. Changes take effect from your next billing cycle, and there are no cancellation fees.',
  },
  {
    question: 'What happens if my subscription becomes inactive?',
    answer:
      'If a subscription lapses, your public listing is hidden so clients only see active, available vendors. Your profile and data are kept safe — renew any time to go live again.',
  },
  {
    // Worded for any page: this list also shows on home and contact, where
    // "the prices on this page" pointed at nothing.
    question: 'Are the subscription prices final?',
    answer:
      'The prices on our Pricing page are indicative list prices. Your exact rate is confirmed during onboarding and may vary by billing cycle or any promotion you qualify for.',
    link: { href: '/pricing', label: 'See pricing' },
  },
];

export const FAQ_GROUPS: FaqGroup[] = [
  { audience: 'clients', label: 'For clients', faqs: CLIENT_FAQS },
  { audience: 'vendors', label: 'For vendors', faqs: VENDOR_FAQS },
];

export const DEFAULT_FAQ_AUDIENCE: FaqAudience = 'clients';
