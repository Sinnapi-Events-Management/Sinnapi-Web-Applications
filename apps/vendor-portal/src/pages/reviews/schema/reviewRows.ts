import { one } from '@/lib/rel';
import type { BookingReviewResponseRel, DirectoryProfile, ReviewModel } from '@/lib/types';
import type { ReplyFilter, ReviewSort, StarFilter } from './reviewFilters';

/**
 * Whether a review is one clients can actually see. Only `published` counts
 * towards the vendor's standing; a review pulled by moderation still belongs in
 * the list, so the vendor knows why their count moved.
 */
export type ReviewVisibility = 'published' | 'pending' | 'hidden' | 'removed';

/** One review, flattened into everything a card needs and nothing it doesn't. */
export type ReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  /** Set when the client changed the review after it was first posted. */
  editedAt: string | null;
  /** The reviewer as the directory resolved them, or the generic fallback. */
  reviewer: string;
  clientId: string | null;
  avatarUrl: string | null;
  bookingId: string | null;
  referenceNo: string | null;
  eventTitle: string | null;
  eventDate: string | null;
  /** The vendor's live reply, or `null` while the review is unanswered. */
  reply: string | null;
  /** When they replied — the edit date if they changed it since. */
  replyAt: string | null;
  visibility: ReviewVisibility;
  /** True only for a published review — the ones carrying the public score. */
  isPublic: boolean;
  /**
   * A reply is owed: published and unanswered. The ONE rule for the To reply
   * tab, its count, the rail figure and the card's gold edge (they used to
   * disagree: the pinned count included reviews moderation had pulled).
   */
  needsReply: boolean;
  /** This vendor has an open report on it, waiting for Sinnapi to decide. */
  reportedOpen: boolean;
};

const VISIBILITIES: readonly string[] = ['published', 'pending', 'hidden', 'removed'];

function toVisibility(status: string): ReviewVisibility {
  return VISIBILITIES.includes(status) ? (status as ReviewVisibility) : 'published';
}

/** The live reply: a withdrawn one leaves a soft-deleted row behind. */
function liveReply(rel: ReviewModel['review_responses']): BookingReviewResponseRel | null {
  const rows = Array.isArray(rel) ? rel : rel ? [rel] : [];
  return rows.find((row) => !row.deleted_at && row.body?.trim()) ?? null;
}

/**
 * Joins each review to its author, its booking and its reply.
 *
 * The name comes from a directory map built once for the page (RLS keeps the
 * profile row out of the embed). An unresolved reviewer reads as "Client":
 * every reviewer has a booking with this vendor, so that is a slow directory,
 * not a stranger.
 */
export function toReviewRows(
  reviews: ReviewModel[],
  profiles: Record<string, DirectoryProfile>,
): ReviewRow[] {
  return reviews.map((review) => {
    const profile = review.client_id ? profiles[review.client_id] : undefined;
    const reply = liveReply(review.review_responses);
    const visibility = toVisibility(review.status);
    const isPublic = visibility === 'published';
    const event = one(review.bookings?.events ?? null);

    return {
      id: review.id,
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.created_at,
      editedAt: review.edited_at ?? null,
      reviewer: profile?.full_name || 'Client',
      clientId: review.client_id,
      avatarUrl: profile?.avatar_url ?? null,
      bookingId: review.booking_id ?? null,
      referenceNo: review.bookings?.reference_no ?? null,
      eventTitle: event?.title ?? null,
      eventDate: review.bookings?.event_date ?? null,
      reply: reply?.body ?? null,
      replyAt: reply ? (reply.edited_at ?? reply.created_at) : null,
      visibility,
      isPublic,
      needsReply: isPublic && !reply,
      reportedOpen: (review.review_reports ?? []).some((r) => r.status === 'open'),
    };
  });
}

/**
 * Whether a review answers the search: reviewer, headline, body, event or
 * booking code. Their own reply is not searched: they wrote it, and matching
 * on it would surface reviews that have nothing to do with what was typed.
 */
export function matchesReviewTerm(row: ReviewRow, term: string): boolean {
  const needle = term.trim().toLowerCase();
  if (!needle) return true;

  return [row.reviewer, row.title, row.body, row.eventTitle, row.referenceNo]
    .map((field) => field ?? '')
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

export type ReviewQuery = {
  reply: ReplyFilter;
  star: StarFilter;
  term: string;
};

/** The three axes applied together, in the browser — none of them costs a request. */
export function filterReviewRows(rows: ReviewRow[], query: ReviewQuery): ReviewRow[] {
  return rows.filter((row) => {
    if (query.reply === 'to-reply' && !row.needsReply) return false;
    if (query.reply === 'replied' && row.reply === null) return false;
    if (query.star !== 0 && row.rating !== query.star) return false;
    return matchesReviewTerm(row, query.term);
  });
}

/**
 * Sorts a copy, never the input. Score ties fall back to recency so the order
 * is total and the list never reshuffles under an unchanged control.
 */
export function sortReviewRows(rows: ReviewRow[], sort: ReviewSort): ReviewRow[] {
  const newestFirst = (a: ReviewRow, b: ReviewRow) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

  return [...rows].sort((a, b) => {
    if (sort === 'newest') return newestFirst(a, b);
    if (sort === 'oldest') return -newestFirst(a, b);
    if (sort === 'lowest') return a.rating - b.rating || newestFirst(a, b);
    return b.rating - a.rating || newestFirst(a, b);
  });
}

/**
 * How many reviews sit under each tab, counted on every row rather than the
 * searched set, so typing narrows the list without rewriting the badges.
 */
export function toReplyCounts(rows: ReviewRow[]): Record<ReplyFilter, number> {
  return {
    'to-reply': rows.filter((row) => row.needsReply).length,
    replied: rows.filter((row) => row.reply !== null).length,
    all: rows.length,
  };
}
