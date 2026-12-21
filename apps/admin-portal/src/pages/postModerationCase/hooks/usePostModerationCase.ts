import { useParams } from 'react-router-dom';
import { useBreadcrumbTitle } from '@sinnapi/ui/router';
import { usePostsContext } from '@sinnapi/ui/posts';
import { useAdmin } from '@/admin/AdminProvider';
import { usePostCase } from '@/pages/postsModeration/hooks/postsModerationApi';

export function usePostModerationCase() {
  const { id = '' } = useParams();
  const { has } = useAdmin();
  const { notify } = usePostsContext();
  const q = usePostCase(id);
  useBreadcrumbTitle(q.data ? `Post by ${q.data.post.author.name}` : 'Post');
  return {
    q,
    canRestrict: has('posts.restrict'),
    done: (message: string) => notify.success(message),
  };
}
