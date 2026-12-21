/**
 * The vocabulary the review list is worked along (redesigned 2026-12-20).
 *
 * Three axes, not one merged filter: "what do I still owe a reply to", "what
 * did the unhappy clients say" and "which review was that" are different
 * questions. The tab answers the first, the star bars the second, search the
 * third.
 */

/** The tabs. `to-reply` is published and unanswered only: see `ReviewRow.needsReply`. */
export type ReplyFilter = 'to-reply' | 'replied' | 'all';

export const REPLY_FILTERS: { value: ReplyFilter; label: string }[] = [
  { value: 'to-reply', label: 'To reply' },
  { value: 'replied', label: 'Replied' },
  { value: 'all', label: 'All' },
];

/** A single score to narrow to, or `0` for every score. */
export type StarFilter = 0 | 1 | 2 | 3 | 4 | 5;

/** The five scores, highest first — the order a distribution is read in. */
export const STAR_SCORES = [5, 4, 3, 2, 1] as const;

export type ReviewSort = 'newest' | 'oldest' | 'lowest' | 'highest';

/**
 * "Lowest rated" sits above "Highest rated" on purpose. A vendor sorting by
 * score is almost always looking for the review that is costing them bookings.
 */
export const REVIEW_SORTS: { value: ReviewSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'lowest', label: 'Lowest rated' },
  { value: 'highest', label: 'Highest rated' },
];

export const DEFAULT_SORT: ReviewSort = 'newest';
