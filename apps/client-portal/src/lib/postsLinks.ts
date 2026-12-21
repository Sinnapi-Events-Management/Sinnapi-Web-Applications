import type { PostAuthor, PostsLinks } from '@sinnapi/ui/posts';

/**
 * Where the posts kit's links go in the client portal.
 *
 * A business has ONE profile: its Discover page, which carries a Posts tab.
 * So a business's name, logo and "View profile" open /discover/vendors/:slug,
 * the way a Facebook Page or LinkedIn company page works. That needs the
 * business to be publicly listed (`listed`). One that posts while hidden from
 * Discover, or a row from before that flag existed, falls back to its posts
 * page under /posts. People and Sinnapi always live under /posts.
 */
export const POSTS_PATH = '/posts';

/** The business's full profile, or null when it has no public one. */
export function vendorProfilePath(
  author: Pick<PostAuthor, 'kind' | 'slug' | 'listed'>,
): string | null {
  return author.kind === 'vendor' && author.slug && author.listed === true
    ? `/discover/vendors/${author.slug}`
    : null;
}

/** The posts-only page: people, Sinnapi, and businesses without a public profile. */
export function authorPostsPath(author: Pick<PostAuthor, 'kind' | 'id'>): string | null {
  if (author.kind === 'sinnapi') return `${POSTS_PATH}/sinnapi`;
  if (!author.id) return null;
  return author.kind === 'vendor'
    ? `${POSTS_PATH}/businesses/${author.id}`
    : `${POSTS_PATH}/people/${author.id}`;
}

export function authorPath(author: Pick<PostAuthor, 'kind' | 'id' | 'slug' | 'listed'>) {
  return vendorProfilePath(author) ?? authorPostsPath(author);
}

export const POSTS_LINKS: PostsLinks = {
  feed: POSTS_PATH,
  post: (id) => `${POSTS_PATH}/${id}`,
  author: authorPath,
  // A hidden business has no profile to request from; `listed` is absent only
  // on rows from before 20261219000001, which keep the old behaviour.
  requestQuote: (author) =>
    author.slug && author.listed !== false ? `/discover/vendors/${author.slug}` : null,
  shareUrl: (id) => `${window.location.origin}${POSTS_PATH}/${id}`,
};
