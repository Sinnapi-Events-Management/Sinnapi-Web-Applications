import type { ApplicantType } from './schema';

// Human labels for the values the vendor application collects. Values map 1:1
// to the `vendor_application_intake` check constraints.

export type Option<V extends string = string> = { value: V; label: string };

export const APPLICANT_TYPES: Option<ApplicantType>[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'registered_business', label: 'Registered business' },
];

/**
 * The one required acceptance. The sentence names everything the intake
 * records as accepted — accuracy, the Vendor Terms, the Escrow Policy and
 * removal for false information — so ticking it gives all four (see
 * `toApplicationPayload`). Edit the wording here and `TermsAcceptance` follows.
 */
export const TERMS_ACCEPTANCE = {
  before: 'I confirm my details are true and I agree to the',
  vendorTerms: { label: 'Vendor Terms', href: '/vendor-terms' },
  and: 'and',
  escrowPolicy: { label: 'Escrow Policy', href: '/escrow-policy' },
  after: '. I understand false information means removal from Sinnapi.',
} as const;

/**
 * The newsletter opt-in, kept apart from `TERMS_ACCEPTANCE` on purpose.
 *
 * GDPR Art.7(2) requires consent to be "clearly distinguishable from the other
 * matters" it is presented alongside — an opt-in bundled into a block of
 * acceptances somebody must tick to proceed is not freely given, and is not
 * valid consent. So this is a separate, optional, unticked box below a divider,
 * and the application submits perfectly well without it.
 *
 * The wording is sent to the server verbatim and stored on the subscription row
 * as the Art.7(1) record. Changing this string changes what future subscribers
 * agreed to — existing records keep the sentence they were actually shown.
 */
export const MARKETING_CONSENT_TEXT =
  'I would like to receive Sinnapi vendor updates, business tips and platform news by email.';

export const MARKETING_CONSENT_DESCRIPTION =
  'Occasional emails about growing your business on Sinnapi — new features, seasonal demand and tips from vendors who book well. No more than twice a month.';

/** What to tell the applicant when a submit does not go through. */
export type FailureReason = 'captcha' | 'alreadyApplied' | 'generic';

export const SUBMIT_ERRORS: Record<FailureReason, string> = {
  captcha:
    "We couldn't confirm you're human. The check above has been reset — give it a moment, then submit again.",
  // The endpoint refuses a second application from an email that is already an
  // approved vendor. Re-submitting cannot help, so the copy must not invite a
  // retry the way the generic message does — it points at the two routes that
  // actually resolve it.
  alreadyApplied:
    'This email address is already registered as a Sinnapi vendor. Sign in to your Business ' +
    'Portal to update your details, or contact support if you think this is a mistake.',
  generic:
    'Something went wrong submitting your application. Please review your details and try again.',
};
