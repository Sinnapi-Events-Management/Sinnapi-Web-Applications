import { PostDetailPage } from '@sinnapi/ui/posts';
import { usePostDetail } from './hooks/usePostDetail';

/** One post with its comments; where shared links and notifications land. */
export default function PostDetail() {
  const { postId } = usePostDetail();
  return <PostDetailPage key={postId} postId={postId} />;
}
