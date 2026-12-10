import type { PostAuthor, PostsLinks } from '@sinnapi/ui/posts';
import { APP } from '@/lib/config';

/**
 * Where the posts kit's links go in the vendor portal. The paths match the
 * client portal's on purpose, so a shared link reads the same in either.
 *
 * Shares point at the client portal when its address is configured: most
 * people a vendor shares a post with are clients, and a client cannot open
 * the vendor portal.
 */
export const POSTS_PATH = '/posts';

export function authorPath(author: Pick<PostAuthor, 'kind' | 'id'>): string | null {
  if (author.kind === 'sinnapi') return `${POSTS_PATH}/sinnapi`;
  if (!author.id) return null;
  return author.kind === 'vendor'
    ? `${POSTS_PATH}/businesses/${author.id}`
    : `${POSTS_PATH}/people/${author.id}`;
}

export const POSTS_LINKS: PostsLinks = {
  feed: POSTS_PATH,
  post: (id) => `${POSTS_PATH}/${id}`,
  author: authorPath,
  // A business does not request quotes from another business here.
  requestQuote: null,
  shareUrl: (id) => `${APP.clientPortalUrl ?? window.location.origin}${POSTS_PATH}/${id}`,
};
