/**
 * The shapes the review console reads, one field per key of
 * `_reviews_admin_json` / `admin_get_review` in
 * supabase/migrations/20261220000005_review_reports_and_moderation.sql.
 */

export type ReviewStatus = 'published' | 'pending' | 'hidden' | 'removed';

export type AdminReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: ReviewStatus;
  moderation_status: 'clean' | 'flagged' | 'removed';
  created_at: string;
  edited_at: string | null;
  moderated_at: string | null;
  moderation_note: string | null;
  /** The moderator's name. */
  moderated_by: string | null;
  vendor: { id: string; name: string; slug: string | null };
  client: { id: string | null; name: string | null; email: string | null };
  booking: { id: string | null; reference_no: string | null; event_date: string | null };
  reply: { body: string; at: string } | null;
  open_reports: number;
  first_open_report_at: string | null;
  open_reasons: string[];
};

export type ReviewReport = {
  id: string;
  reason: string;
  details: string | null;
  status: 'open' | 'reviewed' | 'actioned' | 'dismissed';
  created_at: string;
  reviewed_at: string | null;
  reporter: { id: string | null; name: string | null };
};

export type ReviewHistoryEntry = {
  /** `review.keep` | `review.hide` | `review.remove` | `review.restore`. */
  action: string;
  at: string;
  after: { status?: string; note?: string | null } | null;
  actor: string | null;
};

export type ReviewCase = AdminReview & {
  reports: ReviewReport[];
  history: ReviewHistoryEntry[];
};

export type ReviewQueueCounts = {
  reported: number;
  hidden: number;
  removed: number;
  all: number;
};

export type ReviewFilter = 'reported' | 'hidden' | 'removed' | 'all';

export type ModerationAction = 'keep' | 'hide' | 'remove' | 'restore';
