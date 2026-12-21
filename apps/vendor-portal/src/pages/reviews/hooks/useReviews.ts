import { useMemo } from 'react';
import { useNow } from '@sinnapi/ui';
import { useProfileDirectory, useVendorReviews } from '@/hooks/queries';
import {
  toAverageRating,
  toRatingBands,
  toReplyCounts,
  toReviewRows,
  toReviewStats,
} from '../schema';

/**
 * Every review this vendor has, joined to its author and booking, and measured.
 *
 * Names come back in one directory call for the whole page (RLS keeps the
 * profile row out of the embed). The directory is not part of the loading
 * gate: a card reads "Client" for a moment rather than the page blanking until
 * a secondary read lands.
 *
 * Every figure is derived here from rows already held, so nothing on the page
 * can disagree with the list under it. `now` ticks hourly: the only
 * clock-sensitive figure is a 30-day window.
 */
export function useReviews(vendorId: string) {
  const { data, isLoading, error } = useVendorReviews(vendorId);
  const reviews = useMemo(() => data ?? [], [data]);

  const { profiles } = useProfileDirectory(reviews.map((review) => review.client_id));
  const now = useNow(3_600_000);

  const rows = useMemo(() => toReviewRows(reviews, profiles), [reviews, profiles]);
  const bands = useMemo(() => toRatingBands(rows), [rows]);
  const counts = useMemo(() => toReplyCounts(rows), [rows]);
  const stats = useMemo(() => toReviewStats(rows, now), [rows, now]);
  const average = useMemo(() => toAverageRating(rows), [rows]);
  const publishedCount = useMemo(() => rows.filter((row) => row.isPublic).length, [rows]);

  return {
    rows,
    /** The five scores, highest first, for the rating rail. */
    bands,
    /** How many reviews sit under each tab. */
    counts,
    /** To reply, reply rate, new in 30 days. */
    stats,
    /** The score on the public profile, over published reviews only. */
    average,
    /** How many reviews clients can actually see — the denominator of `average`. */
    publishedCount,
    isLoading,
    error,
    /** True when this vendor has never been reviewed — not merely filtered to nothing. */
    isEmpty: !isLoading && !error && rows.length === 0,
  };
}
