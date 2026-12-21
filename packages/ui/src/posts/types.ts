/**
 * The posts kit's vocabulary — the JSON the posts RPCs return
 * (`_post_card`, `_post_comment_json`, `my_posting_status`, `get_post_author`
 * in supabase/migrations/20261210000002_posts_rpc.sql). Kept in one place so
 * all three portals read the same shapes.
 */

export type PostAuthorKind = 'person' | 'vendor' | 'sinnapi';
export type PostKind = 'original' | 'repost' | 'quote';
export type PostStatus = 'published' | 'held' | 'hidden' | 'removed';
export type FeedTab = 'for_you' | 'following';
/** Which identity the writer acts as; the portal decides the default. */
export type PostIdentity = PostAuthorKind;

export type PostAuthor = {
  kind: PostAuthorKind;
  /** Profile id for a person, vendor id for a business, null for Sinnapi. */
  id: string | null;
  name: string;
  avatar_url: string | null;
  slug: string | null;
  official: boolean;
  /**
   * A business whose public profile exists (active, visibility public). Only
   * then may a portal link to it. Absent on rows from before 20261219000001.
   */
  listed?: boolean;
};

export type PostMedia = {
  id: string;
  type: 'image' | 'video';
  /** Path in the private `post-media` bucket; signed before display. */
  path: string;
  mime: string;
  width: number | null;
  height: number | null;
  duration: number | null;
  alt: string | null;
};

export type PostCategory = { id: string; key: string; name: string };

export type PostViewer = {
  is_mine: boolean;
  liked: boolean;
  reposted: boolean;
  following_author: boolean;
  can_edit: boolean;
};

export type Post = {
  id: string;
  kind: PostKind;
  status: PostStatus;
  held_reasons: string[];
  status_reason: string | null;
  body: string | null;
  embed_url: string | null;
  category: PostCategory | null;
  comments_enabled: boolean;
  created_at: string;
  published_at: string | null;
  edited_at: string | null;
  counts: { likes: number; comments: number; reposts: number };
  author: PostAuthor;
  media: PostMedia[];
  /** The reposted/quoted post, `{ id, unavailable: true }` when it is gone. */
  original: Post | { id: string; unavailable: true } | null;
  viewer: PostViewer;
};

export type PostComment = {
  id: string;
  post_id: string;
  parent_id: string | null;
  body: string;
  status: PostStatus;
  held_reasons: string[];
  reply_count: number;
  created_at: string;
  author: PostAuthor;
  viewer: { is_mine: boolean; can_delete: boolean };
};

export type PostingRestriction = {
  scope: 'posts' | 'comments' | 'all';
  ends_at: string | null;
  reason: string;
};

export type PostingStatus = {
  identities: PostAuthor[];
  account_active: boolean;
  is_new_account: boolean;
  restriction: PostingRestriction | null;
  posts_today: number;
  posts_limit: number;
  comments_today: number;
  comments_limit: number;
  edit_window_minutes: number;
  max_video_seconds: number;
  max_video_bytes: number;
  max_image_bytes: number;
};

export type AuthorProfile = {
  author: PostAuthor;
  follower_count: number | null;
  following_count: number | null;
  post_count: number;
  /** A business's public facts (20261219000001). Null for people and Sinnapi. */
  details?: AuthorDetails | null;
  viewer: { is_me: boolean; following: boolean; blocked: boolean };
};

export type AuthorDetails = {
  category: string | null;
  city: string | null;
  /** Null until the business has a review. */
  rating: number | null;
  review_count: number;
};

/** A row of the "Businesses to follow" card. `following` is set client-side after a follow. */
export type SuggestedBusiness = {
  author: PostAuthor;
  follower_count: number;
  last_post_at: string | null;
  following?: boolean;
};

export type FollowRow = {
  author: PostAuthor;
  followed_at: string;
  viewer_following: boolean;
};

/** Report reasons, in the order the dialog lists them (values = moderation_reason). */
export type ReportReason = 'off_platform' | 'scam' | 'spam' | 'abuse' | 'profanity' | 'other';

/** A file chosen in the composer, before and after upload. */
export type DraftMedia = {
  key: string;
  file: File;
  type: 'image' | 'video';
  previewUrl: string;
  duration: number | null;
  width: number | null;
  height: number | null;
  alt: string;
};

export function isUnavailable(
  original: Post['original'],
): original is { id: string; unavailable: true } {
  return !!original && 'unavailable' in original;
}
