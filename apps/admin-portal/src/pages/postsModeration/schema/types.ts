import type { Post, PostComment } from '@sinnapi/ui/posts';

/** The account behind a post or comment (`_posts_account_json`). */
export type ModerationAccount = {
  profile_id: string;
  name: string | null;
  email: string | null;
  status: string;
  joined_at: string;
  is_new_account: boolean;
  removed_posts: number;
  removed_comments: number;
  active_restriction: {
    id: string;
    scope: RestrictionScope;
    ends_at: string | null;
    reason: string;
  } | null;
};

export type ModerationReport = {
  id: string;
  reason: string;
  details: string | null;
  status: 'open' | 'dismissed' | 'actioned';
  created_at: string;
  reporter: { profile_id: string; name: string | null };
};

/** One row of `admin_list_posts`. */
export type QueuedPost = {
  post: Post;
  held_reasons: string[];
  report_count: number;
  reports: ModerationReport[];
  account: ModerationAccount;
  moderated_at: string | null;
  moderated_by: string | null;
};

/** `admin_get_post`: a queued post plus its audit trail. */
export type PostCase = QueuedPost & {
  deleted_at: string | null;
  history: {
    action: string;
    at: string;
    actor: string | null;
    after: Record<string, unknown> | null;
  }[];
};

export type QueuedComment = {
  comment: PostComment;
  post_excerpt: string | null;
  held_reasons: string[];
  report_count: number;
  reports: ModerationReport[];
  account: ModerationAccount;
};

export type QueueCounts = {
  held_posts: number;
  hidden_posts: number;
  reported_posts: number;
  held_comments: number;
  reported_comments: number;
};

export type RestrictionScope = 'posts' | 'comments' | 'all';

export type PostingRestriction = {
  id: string;
  scope: RestrictionScope;
  reason: string;
  ends_at: string | null;
  created_at: string;
  lifted_at: string | null;
  active: boolean;
  created_by: string | null;
  account: { profile_id: string; name: string | null; email: string | null };
};

export type ModerationTerm = {
  id: string;
  term: string;
  kind: 'profanity' | 'scam_phrase';
  created_at: string;
};

export type PostFilter = 'needs_review' | 'reported' | 'removed' | 'all';
export type CommentFilter = 'needs_review' | 'reported' | 'removed';
