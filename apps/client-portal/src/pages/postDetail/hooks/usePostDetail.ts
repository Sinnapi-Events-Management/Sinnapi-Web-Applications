import { useParams } from 'react-router-dom';
import { useBreadcrumbTitle } from '@sinnapi/ui/router';
import { usePost } from '@sinnapi/ui/posts';

export function usePostDetail() {
  const { id = '' } = useParams();
  // Same query the page renders from, so this costs no extra request.
  const post = usePost(id);
  useBreadcrumbTitle(post.data ? `Post by ${post.data.author.name}` : 'Post');
  return { postId: id };
}
