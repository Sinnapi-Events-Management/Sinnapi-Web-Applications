import type { PostAuthor, ReportReason } from '../types';

/**
 * Every sentence the posts kit shows, in the plain words Sinnapi's users know
 * from WhatsApp and Facebook. Error tokens are the `raise exception` codes in
 * the posts RPCs; `rpcErrorMessage` matches them.
 */
export const POST_ERRORS: Record<string, string> = {
  posting_restricted:
    'Sinnapi has stopped this account from posting for now. Contact support if you think this is a mistake.',
  account_not_active: 'Your account is not active, so you cannot post right now.',
  post_limit_reached: 'You have reached today’s limit for posts. Try again tomorrow.',
  comment_limit_reached: 'You have reached today’s limit for comments. Try again tomorrow.',
  vendor_not_active: 'Your business is not active, so it cannot post right now.',
  not_allowed_as_person: 'This account cannot post as a person.',
  not_allowed_as_sinnapi: 'You cannot post as Sinnapi.',
  post_too_long: 'That post is too long. Keep it under 2,000 characters.',
  comment_too_long: 'That comment is too long. Keep it under 1,000 characters.',
  empty_post: 'Write something or add a photo or video first.',
  empty_comment: 'Write a comment first.',
  quote_needs_text: 'Add a few words to go with your repost.',
  too_many_media: 'You can add up to 10 photos and videos to one post.',
  image_too_large: 'One of the photos is too large. Photos can be up to 10 MB.',
  video_too_large: 'The video is too large. Videos can be up to 100 MB.',
  video_too_long: 'The video is too long. Videos can be up to 90 seconds.',
  media_type_not_allowed: 'Only JPG, PNG and WebP photos and MP4 or WebM videos can be posted.',
  media_not_uploaded: 'A photo or video did not finish uploading. Remove it and add it again.',
  media_still_processing: 'A photo or video is still being saved. Wait a moment, then post again.',
  media_path_not_yours: 'A photo or video did not finish uploading. Remove it and add it again.',
  embed_not_allowed: 'Only YouTube and Vimeo videos can be added as a link.',
  post_not_found: 'This post is no longer available.',
  comment_not_found: 'This comment is no longer available.',
  comments_disabled: 'Comments are turned off for this post.',
  edit_window_closed: 'Posts can only be edited for a short time after posting.',
  post_not_editable: 'This post can no longer be edited.',
  cannot_report_own: 'You cannot report your own post.',
  cannot_follow_self: 'You cannot follow yourself.',
  cannot_block_self: 'You cannot block yourself.',
  author_not_found: 'This account is no longer available.',
};

/** Why a post or comment is waiting, as its author reads it. */
export const HELD_REASON_COPY: Record<string, string> = {
  contact_details: 'it mentions a phone number, email or WhatsApp',
  link: 'it has a link',
  scam: 'it mentions sending money in a way that is often used by scammers',
  profanity: 'it may contain offensive words',
  video: 'it has a video',
  new_account: 'your account is new',
};

export function heldExplanation(reasons: string[]): string {
  const parts = reasons.map((r) => HELD_REASON_COPY[r]).filter(Boolean);
  const why = parts.length ? ` because ${joinWords(parts)}` : '';
  return `Waiting for review. Only you can see this until Sinnapi checks it${why}. We check posts like this so nobody is asked to pay outside Sinnapi.`;
}

/** The same reasons, short, for the moderator. */
export const HELD_REASON_LABEL: Record<string, string> = {
  contact_details: 'Contact details',
  link: 'Link',
  scam: 'Scam phrase',
  profanity: 'Bad language',
  video: 'Video',
  new_account: 'New account',
};

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'off_platform', label: 'Asking to pay outside Sinnapi' },
  { value: 'scam', label: 'Scam or fake business' },
  { value: 'spam', label: 'Spam' },
  { value: 'abuse', label: 'Abusive or offensive' },
  { value: 'profanity', label: 'Bad language' },
  { value: 'other', label: 'Something else' },
];

export function reportReasonLabel(value: string): string {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? 'Something else';
}

export function authorKindLabel(author: PostAuthor): string {
  if (author.kind === 'sinnapi') return 'Official';
  return author.kind === 'vendor' ? 'Business' : 'Client';
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words[0]?.[0] ?? '') + (words.length > 1 ? (words[words.length - 1][0] ?? '') : '');
}

function joinWords(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** "now", "5m", "3h", "2d", then a date — the feed convention (no "ago"). */
export function shortTime(iso: string | null, now: number = Date.now()): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: new Date(iso).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric',
  });
}

export function fullTime(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function countLabel(n: number, one: string, many: string = `${one}s`): string {
  return `${n.toLocaleString('en-UG')} ${n === 1 ? one : many}`;
}
