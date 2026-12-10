'use client';
import { useEffect, useRef } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Paper, Skeleton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import { usePost } from '../hooks/postsApi';
import { CommentsSection, type CommentsSectionHandle } from '../organisms/CommentsSection';
import { PostCard } from '../organisms/PostCard';
import { POST_ERRORS } from '../schema/copy';
import { isUnavailable } from '../types';

/**
 * One post and its comments. Arriving with `#comments` (the comment button
 * on a feed card) puts the cursor straight in the comment box.
 */
export function PostDetailPage({ postId }: { postId: string }) {
  const { links } = usePostsContext();
  const navigate = useNavigate();
  const location = useLocation();
  const q = usePost(postId);
  const comments = useRef<CommentsSectionHandle>(null);

  // A plain repost has no comments of its own: they belong to the original.
  const post =
    q.data && q.data.kind === 'repost' && q.data.original && !isUnavailable(q.data.original)
      ? q.data.original
      : q.data;

  const wantsComments = location.hash === '#comments';
  useEffect(() => {
    if (wantsComments && post) comments.current?.focus();
  }, [wantsComments, post?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // `location.key` is "default" on the first page of a visit (a shared link):
  // there is nothing to go back to, so Back goes to the feed instead.
  const back = () => (location.key === 'default' ? navigate(links.feed) : navigate(-1));

  return (
    <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={back}
          color="inherit"
          sx={{ minHeight: 44, fontWeight: 700 }}
        >
          Back
        </Button>
      </Box>
      {q.isLoading ? (
        <Skeleton variant="rounded" height={260} sx={{ borderRadius: 3.5 }} />
      ) : q.error || !post ? (
        <Alert
          severity="info"
          action={
            <Button component={RouterLink} to={links.feed} color="inherit">
              Go to posts
            </Button>
          }
        >
          {rpcErrorMessage(q.error, POST_ERRORS)}
        </Alert>
      ) : (
        <>
          <PostCard post={q.data!} onComment={() => comments.current?.focus()} />
          {post.status !== 'removed' && (
            <Paper
              variant="outlined"
              sx={{ borderRadius: 3.5, p: { xs: 2, sm: 2.5 } }}
              id="comments"
            >
              <CommentsSection ref={comments} post={post} />
            </Paper>
          )}
        </>
      )}
    </Box>
  );
}
