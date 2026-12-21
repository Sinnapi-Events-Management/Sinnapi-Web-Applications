import type { ModerationAction, ReviewFilter, ReviewStatus } from './types';

/** The tabs, in the order a moderator works them. */
export const REVIEW_TABS: readonly ReviewFilter[] = ['reported', 'hidden', 'removed', 'all'];

export const TAB_LABEL: Record<ReviewFilter, string> = {
  reported: 'Reported',
  hidden: 'Hidden',
  removed: 'Removed',
  all: 'All reviews',
};

export const TAB_EMPTY: Record<ReviewFilter, string> = {
  reported: 'No reported reviews. Vendors can report a review from their Reviews page.',
  hidden: 'No hidden reviews.',
  removed: 'No removed reviews.',
  all: 'No reviews yet.',
};

/** `moderation_reason`, in the words the vendor picked from. */
export const REASON_LABEL: Record<string, string> = {
  spam: 'Fake or spam',
  abuse: 'Rude or insulting',
  profanity: 'Bad language',
  scam: 'False claims',
  off_platform: 'Phone number or outside payment',
  other: 'Something else',
};

export const reasonLabel = (reason: string) => REASON_LABEL[reason] ?? 'Something else';

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  published: 'On the profile',
  pending: 'Pending',
  hidden: 'Hidden',
  removed: 'Removed',
};

export const ACTION_LABEL: Record<string, string> = {
  'review.keep': 'Kept it up',
  'review.hide': 'Hid it',
  'review.remove': 'Removed it',
  'review.restore': 'Restored it',
};

/** What the toast says after each decision. */
export const ACTION_DONE: Record<ModerationAction, string> = {
  keep: 'Review kept. Its reports are closed and the vendor was told.',
  hide: 'Review hidden. The client and the vendor were told.',
  remove: 'Review removed. The client and the vendor were told.',
  restore: 'Review restored to the profile. The client was told.',
};

/**
 * Ready notes for Hide and Remove. The client reads the note, so each is one
 * plain sentence about the review, never about the person.
 */
export const NOTE_PRESETS = [
  'It shares a phone number or asks for payment outside Sinnapi.',
  'It uses rude or insulting language.',
  'It is not about this vendor’s work.',
  'It looks fake or was posted by mistake.',
];

/** Refusals the review RPCs raise, as sentences. */
export const MODERATION_ERRORS: Record<string, string> = {
  note_required: 'Write a short note first. The client will read it.',
  invalid_action: 'That action does not fit this review any more. Refresh and try again.',
  review_not_found: 'This review no longer exists.',
  unauthorized: 'You need the moderation permission to do this.',
  admin_list_reviews:
    'The review console is not set up on this database yet (migration 20261220000005).',
  moderate_review:
    'The review console is not set up on this database yet (migration 20261220000005).',
};
