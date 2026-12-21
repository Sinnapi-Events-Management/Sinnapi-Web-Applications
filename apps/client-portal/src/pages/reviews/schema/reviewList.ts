import { canEditReview, type ReviewQueueRow } from '@sinnapi/ui/reviews';

/**
 * The rules behind the My ratings page (redesigned 2026-12-20): its two tabs,
 * its sort, each row's status and the summary strip. Pure — no React, no MUI —
 * so the page hook and the cards read one definition of each.
 */

export type ReviewTab = 'to-rate' | 'rated';

export type ReviewSort = 'newest' | 'oldest' | 'highest' | 'lowest';

export const REVIEW_TABS: ReviewTab[] = ['to-rate', 'rated'];

export const REVIEW_SORT_OPTIONS: { value: ReviewSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Most stars' },
  { value: 'lowest', label: 'Fewest stars' },
];

export const DEFAULT_SORT: ReviewSort = 'newest';

/**
 * Rows on the To rate tab have no stars yet, so sorting them by stars would
 * be a control that does nothing. That tab offers the date sorts only.
 */
export function sortOptionsFor(tab: ReviewTab) {
  return tab === 'rated'
    ? REVIEW_SORT_OPTIONS
    : REVIEW_SORT_OPTIONS.filter((o) => o.value === 'newest' || o.value === 'oldest');
}

/** The sort actually applied: a star sort carried onto To rate falls back. */
export function effectiveSort(tab: ReviewTab, sort: ReviewSort): ReviewSort {
  return sortOptionsFor(tab).some((o) => o.value === sort) ? sort : DEFAULT_SORT;
}

/**
 * Where a row stands, in the client's words.
 *
 * - `waiting`    no rating yet
 * - `just-rated` rated during this visit; the row stays on To rate so it
 *                does not move away from the thumb that tapped it
 * - `editable`   rated, and can still be changed
 * - `final`      the vendor replied, so the rating is locked
 * - `taken-down` moderation took it down
 */
export type ReviewRowStatus = 'waiting' | 'just-rated' | 'editable' | 'final' | 'taken-down';

export function reviewRowStatus(row: ReviewQueueRow, held: boolean): ReviewRowStatus {
  if (!row.review_id) return 'waiting';
  if (held) return 'just-rated';
  if (row.review_status && row.review_status !== 'published') return 'taken-down';
  return canEditReview({ status: row.review_status, isLocked: row.is_locked })
    ? 'editable'
    : 'final';
}

/**
 * The date a row is sorted by: when the client rated it for a rated row (or
 * last changed it), and when the job happened for one still waiting.
 */
export function rowSortDate(row: ReviewQueueRow): number {
  const raw = row.review_id
    ? (row.review_edited_at ?? row.review_created_at)
    : (row.started_at ?? row.event_date);
  const time = raw ? new Date(raw).getTime() : NaN;
  return Number.isNaN(time) ? 0 : time;
}

/** Vendor, event or booking code, any case, any part. */
export function matchesQuery(row: ReviewQueueRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [row.vendor_name, row.event_title, row.reference_no].some((field) =>
    (field ?? '').toLowerCase().includes(q),
  );
}

export function sortRows(rows: ReviewQueueRow[], sort: ReviewSort): ReviewQueueRow[] {
  const byDate = (a: ReviewQueueRow, b: ReviewQueueRow) => rowSortDate(b) - rowSortDate(a);
  const copy = [...rows];
  switch (sort) {
    case 'oldest':
      return copy.sort((a, b) => -byDate(a, b));
    case 'highest':
      return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byDate(a, b));
    case 'lowest':
      return copy.sort((a, b) => (a.rating ?? 6) - (b.rating ?? 6) || byDate(a, b));
    default:
      return copy.sort(byDate);
  }
}

export type ReviewsSummary = {
  /** Still waiting for a rating. */
  toRate: number;
  /** Rated, in any state. */
  rated: number;
  /** Rated reviews the vendor has answered. */
  replies: number;
  /** The client's own average over published ratings, or `null` with none. */
  average: number | null;
};

export function summarise(rows: ReviewQueueRow[]): ReviewsSummary {
  const rated = rows.filter((r) => r.review_id);
  const published = rated.filter(
    (r) => r.rating && (r.review_status ?? 'published') === 'published',
  );
  const total = published.reduce((sum, r) => sum + (r.rating ?? 0), 0);
  return {
    toRate: rows.length - rated.length,
    rated: rated.length,
    replies: rated.filter((r) => r.reply_body?.trim()).length,
    average: published.length ? total / published.length : null,
  };
}
