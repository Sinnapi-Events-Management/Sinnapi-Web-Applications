import type { PostFilter, RestrictionScope } from './types';

/**
 * The console's tabs, in the order they are worked. The first is the default
 * (`useUrlTab` represents it by the absence of `?tab=`), so it stays first.
 */
export const MODERATION_TABS = [
  'needs_review',
  'reported',
  'comments',
  'removed',
  'all',
  'restrictions',
  'words',
] as const;
export type ModerationTab = (typeof MODERATION_TABS)[number];

export const TAB_LABEL: Record<ModerationTab, string> = {
  needs_review: 'Needs review',
  reported: 'Reported',
  comments: 'Comments',
  removed: 'Removed',
  all: 'All posts',
  restrictions: 'Posting restrictions',
  words: 'Word list',
};

/** Which `admin_list_posts` filter a post tab reads. */
export const POST_TAB_FILTER: Partial<Record<ModerationTab, PostFilter>> = {
  needs_review: 'needs_review',
  reported: 'reported',
  removed: 'removed',
  all: 'all',
};

export const TAB_EMPTY: Record<ModerationTab, string> = {
  needs_review: 'Nothing waiting. Held and hidden posts show up here.',
  reported: 'No published post has an open report.',
  comments: 'No comments waiting for review.',
  removed: 'No removed posts.',
  all: 'No posts match.',
  restrictions: 'Nobody is stopped from posting.',
  words: 'No words yet.',
};

/**
 * Removal reasons. The author sees the one picked, word for word, so these
 * are written to them, not to the moderator.
 */
export const REMOVE_REASONS = [
  'Asks for payment outside Sinnapi',
  'Shares contact details',
  'Scam or fake business',
  'Spam',
  'Offensive or abusive',
  'Not about events',
] as const;

export const SCOPE_LABEL: Record<RestrictionScope, string> = {
  posts: 'Posts',
  comments: 'Comments',
  all: 'Posts and comments',
};

export const RESTRICT_DURATIONS: { days: number | null; label: string }[] = [
  { days: 1, label: '1 day' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: null, label: 'Until lifted' },
];

export const TERM_KIND_LABEL = {
  scam_phrase: 'Scam phrase',
  profanity: 'Bad language',
} as const;

export const MODERATION_ERRORS: Record<string, string> = {
  reason_required: 'Give a reason of at least three characters.',
  cannot_restrict_self: 'You can’t restrict your own account.',
  invalid_days: 'Pick a length between 1 day and 10 years.',
  term_too_short: 'A word or phrase needs at least two characters.',
  restriction_not_found: 'That restriction was already lifted.',
  post_not_found: 'This post was deleted by its author.',
  comment_not_found: 'This comment was deleted by its author.',
  profile_not_found: 'That account no longer exists.',
  unauthorized: 'You don’t have permission to do this.',
};
