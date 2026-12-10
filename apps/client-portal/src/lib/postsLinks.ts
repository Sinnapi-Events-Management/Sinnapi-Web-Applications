import type { PostAuthor, PostsLinks } from '@sinnapi/ui/posts';

/**
 * Where the posts kit's links go in the client portal. Authors live under
 * /posts so the breadcrumb reads Posts › name; a business's "Request quote"
 * goes to its Discover page, where the quote request already lives.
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
  requestQuote: (author) => (author.slug ? `/discover/vendors/${author.slug}` : null),
  shareUrl: (id) => `${window.location.origin}${POSTS_PATH}/${id}`,
};
