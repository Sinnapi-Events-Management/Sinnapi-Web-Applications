/**
 * Why a vendor reports a review, in plain words (`moderation_reason` on the
 * server). "Off platform" is the one Sinnapi cares most about: a review that
 * gives a phone number or asks for cash outside the app.
 */
export type ReportReason = 'spam' | 'abuse' | 'profanity' | 'scam' | 'off_platform' | 'other';

export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: 'spam', label: 'Fake or spam', hint: 'Not a real client, or not about our work' },
  { value: 'abuse', label: 'Rude or insulting', hint: 'Attacks a person, not the service' },
  { value: 'profanity', label: 'Bad language', hint: 'Swearing or vulgar words' },
  { value: 'scam', label: 'False claims', hint: 'Says things that did not happen' },
  {
    value: 'off_platform',
    label: 'Phone number or outside payment',
    hint: 'Shares contacts or asks to pay outside Sinnapi',
  },
  { value: 'other', label: 'Something else', hint: 'Tell us below' },
];

/** The refusals `report_review` can raise, as sentences. */
export const REPORT_ERRORS: Record<string, string> = {
  review_not_reportable: 'This review is already off your profile.',
  review_not_found: 'This review no longer exists.',
  invalid_reason: 'Pick a reason first.',
  unauthorized: 'You can only report reviews of your own business.',
  report_review: 'Reporting is not switched on yet. Please try again later.',
};
