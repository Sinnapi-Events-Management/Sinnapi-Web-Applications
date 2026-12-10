import type { PostAuthor, PostsLinks } from '@sinnapi/ui/posts';

/**
 * Where the posts kit's links go in the admin portal. A post opens its
 * moderation case; a business opens its admin vendor page. A person has no
 * single admin page (they may be a client or a vendor's owner), so their
 * name is not a link here.
 */
export const POSTS_LINKS: PostsLinks = {
  feed: '/posts',
  post: (id) => `/posts/${id}`,
  author: (author: PostAuthor) =>
    author.kind === 'vendor' && author.id ? `/vendors/${author.id}` : null,
  requestQuote: null,
  shareUrl: (id) =>
    `${(import.meta.env.VITE_CLIENT_PORTAL_URL as string | undefined) ?? window.location.origin}/posts/${id}`,
};
