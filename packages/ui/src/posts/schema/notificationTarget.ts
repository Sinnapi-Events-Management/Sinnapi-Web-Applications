import type { PostsLinks } from '../PostsProvider';

/**
 * Where a `post.*` notification opens, through the portal's own posts links,
 * so the client and vendor portals route them the same way without a copy.
 * The payloads come from 20261210000005_posts_notifications.sql.
 */
export function postNotificationTarget(
  data: Record<string, unknown> | null,
  links: Pick<PostsLinks, 'feed' | 'post' | 'author'>,
): { path: string; label: string } {
  const str = (key: string) => {
    const v = data?.[key];
    return typeof v === 'string' && v.length > 0 ? v : null;
  };
  const postId = str('post_id');
  if (postId) {
    const commentId = str('comment_id');
    return commentId
      ? { path: `${links.post(postId)}#comments`, label: 'View comment' }
      : { path: links.post(postId), label: 'View post' };
  }
  const targetId = str('follow_target_id');
  if (targetId) {
    const kind = str('follow_target_kind') === 'vendor' ? 'vendor' : 'person';
    const path = links.author({
      kind,
      id: targetId,
      name: '',
      avatar_url: null,
      slug: null,
      official: false,
    });
    if (path) return { path: `${path}?tab=followers`, label: 'See followers' };
  }
  return { path: links.feed, label: 'Open posts' };
}
