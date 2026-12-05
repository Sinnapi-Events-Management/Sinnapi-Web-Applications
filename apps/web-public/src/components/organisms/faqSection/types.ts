/** Who a group of questions is for — also the tab key. */
export type FaqAudience = 'clients' | 'vendors';

export type Faq = {
  question: string;
  answer: string;
  /** Optional follow-up link rendered under the answer. */
  link?: { href: string; label: string };
};

export type FaqGroup = {
  audience: FaqAudience;
  /** Tab label, e.g. "For clients". */
  label: string;
  faqs: Faq[];
};
