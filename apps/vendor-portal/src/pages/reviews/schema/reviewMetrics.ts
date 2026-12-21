import type { ReviewRow } from './reviewRows';
import { STAR_SCORES } from './reviewFilters';

/** Reviews newer than this are "new" in the rating rail. */
const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** One score in the distribution, with its share of the published total. */
export type RatingBand = {
  star: number;
  count: number;
  /** `0`–`1` of the published reviews, for the bar's width. */
  share: number;
};

/**
 * The score a client sees on the public profile: published reviews only. A
 * review in moderation is not on the profile, so counting it would put a
 * number here the vendor could not find anywhere a client looks.
 */
export function toAverageRating(rows: ReviewRow[]): number {
  const published = rows.filter((row) => row.isPublic);
  if (published.length === 0) return 0;
  return published.reduce((sum, row) => sum + row.rating, 0) / published.length;
}

/**
 * The five scores, highest first, always all five. A score nobody gave keeps
 * its row: "no 1★ reviews" is the point of a distribution, and dropping empty
 * bands would make the chart change height as reviews arrive.
 */
export function toRatingBands(rows: ReviewRow[]): RatingBand[] {
  const published = rows.filter((row) => row.isPublic);
  const counts = new Map<number, number>(STAR_SCORES.map((star) => [star, 0]));
  for (const row of published) counts.set(row.rating, (counts.get(row.rating) ?? 0) + 1);

  return STAR_SCORES.map((star) => {
    const count = counts.get(star) ?? 0;
    return { star, count, share: published.length ? count / published.length : 0 };
  });
}

/** The three figures under the score in the rating rail. */
export type ReviewStats = {
  /** Published and unanswered — the same rule as the To reply tab. */
  toReply: number;
  /**
   * Share of published reviews answered, or `null` with none. Over published
   * reviews because those are the only ones a reply can be owed on; a pulled
   * review left unanswered is not a missed reply.
   */
  replyRate: number | null;
  /** Reviews received in the last 30 days. */
  recent: number;
};

export function toReviewStats(rows: ReviewRow[], now: number): ReviewStats {
  const published = rows.filter((row) => row.isPublic);
  const answered = published.filter((row) => row.reply !== null).length;
  return {
    toReply: published.length - answered,
    replyRate: published.length ? answered / published.length : null,
    recent: rows.filter((row) => now - new Date(row.createdAt).getTime() <= RECENT_WINDOW_MS)
      .length,
  };
}
