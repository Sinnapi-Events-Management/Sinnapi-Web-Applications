'use client';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, IconButton, Paper, TextField, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { ConfirmDialog } from '../../organisms/ConfirmDialog';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { PostAvatar } from '../atoms/PostAvatar';
import { usePostsContext } from '../PostsProvider';
import { useAddComment, useComments, useDeleteComment, usePostingStatus } from '../hooks/postsApi';
import { POST_ERRORS, fullTime, heldExplanation, shortTime } from '../schema/copy';
import { COMMENT_MAX_BODY } from '../schema/media';
import { ReportDialog } from './ReportDialog';
import type { Post, PostComment } from '../types';

export type CommentsSectionHandle = { focus: () => void };

/**
 * Comments under a post: top-level oldest first, one level of replies opened
 * on demand, a composer at the foot. Replying to a reply attaches to the
 * top-level comment (the server does the same).
 */
export const CommentsSection = forwardRef<CommentsSectionHandle, { post: Post }>(
  function CommentsSection({ post }, ref) {
    const { notify, portal } = usePostsContext();
    const status = usePostingStatus();
    const comments = useComments(post.id, null);
    const add = useAddComment();
    const input = useRef<HTMLTextAreaElement>(null);
    const [body, setBody] = useState('');
    const [replyTo, setReplyTo] = useState<PostComment | null>(null);

    useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);

    const list = comments.data?.pages.flat() ?? [];
    const restriction = status.data?.restriction;
    const blocked = !!restriction && restriction.scope !== 'posts';
    const canWrite = post.status === 'published' && post.comments_enabled && !blocked;

    const send = () => {
      const text = body.trim();
      if (!text) return;
      add.mutate(
        {
          postId: post.id,
          body: text,
          parentId: replyTo ? (replyTo.parent_id ?? replyTo.id) : null,
        },
        {
          onSuccess: (c) => {
            setBody('');
            setReplyTo(null);
            if (c.status === 'held')
              notify.info('Your comment will appear once Sinnapi has checked it.');
          },
          onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)),
        },
      );
    };

    return (
      <Box
        component="section"
        aria-label="Comments"
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Typography variant="h6" component="h2">
          Comments
        </Typography>

        {comments.isLoading ? (
          <Typography color="text.secondary">Loading comments…</Typography>
        ) : list.length === 0 ? (
          <Typography color="text.secondary">
            {post.comments_enabled
              ? 'No comments yet. Be the first.'
              : 'Comments are turned off for this post.'}
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {list.map((c) => (
              <CommentThread
                key={c.id}
                comment={c}
                post={post}
                canReply={canWrite}
                onReply={(target) => {
                  setReplyTo(target);
                  input.current?.focus();
                }}
              />
            ))}
            {comments.hasNextPage && (
              <Button
                onClick={() => void comments.fetchNextPage()}
                disabled={comments.isFetchingNextPage}
                sx={{ alignSelf: 'flex-start', fontWeight: 700 }}
              >
                View more comments
              </Button>
            )}
          </Box>
        )}

        {post.comments_enabled && portal !== 'admin' && (
          <Paper
            variant="outlined"
            sx={{ borderRadius: 3, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            {blocked && (
              <Alert severity="error">
                Sinnapi has stopped this account from commenting for now.
              </Alert>
            )}
            {replyTo && (
              <Chip
                label={`Replying to ${replyTo.author.name}`}
                onDelete={() => setReplyTo(null)}
                sx={{ alignSelf: 'flex-start' }}
              />
            )}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
              <TextField
                inputRef={input}
                fullWidth
                multiline
                maxRows={6}
                placeholder="Write a comment…"
                inputProps={{ 'aria-label': 'Write a comment', maxLength: COMMENT_MAX_BODY }}
                value={body}
                disabled={!canWrite}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send();
                }}
              />
              <IconButton
                aria-label="Send comment"
                onClick={send}
                disabled={!canWrite || !body.trim() || add.isPending}
                sx={{
                  bgcolor: 'secondary.dark',
                  color: 'common.white',
                  width: 48,
                  height: 48,
                  '&:hover': { bgcolor: 'secondary.main' },
                }}
              >
                <SendIcon />
              </IconButton>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Keep it friendly. Phone numbers, emails and WhatsApp are checked before they appear.
            </Typography>
          </Paper>
        )}
      </Box>
    );
  },
);

function CommentThread({
  comment,
  post,
  canReply,
  onReply,
}: {
  comment: PostComment;
  post: Post;
  canReply: boolean;
  onReply: (c: PostComment) => void;
}) {
  const [open, setOpen] = useState(false);
  const replies = useComments(post.id, comment.id, open);
  const list = replies.data?.pages.flat() ?? [];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <CommentItem comment={comment} post={post} canReply={canReply} onReply={onReply} />
      <Box sx={{ pl: 6, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {comment.reply_count > 0 && !open && (
          <Button
            onClick={() => setOpen(true)}
            sx={{ alignSelf: 'flex-start', fontWeight: 700, minHeight: 36 }}
          >
            View {comment.reply_count === 1 ? '1 reply' : `${comment.reply_count} replies`}
          </Button>
        )}
        {open &&
          list.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              post={post}
              canReply={canReply}
              onReply={onReply}
              small
            />
          ))}
        {open && replies.hasNextPage && (
          <Button
            onClick={() => void replies.fetchNextPage()}
            sx={{ alignSelf: 'flex-start', fontWeight: 700 }}
          >
            More replies
          </Button>
        )}
      </Box>
    </Box>
  );
}

function CommentItem({
  comment,
  post,
  canReply,
  onReply,
  small,
}: {
  comment: PostComment;
  post: Post;
  canReply: boolean;
  onReply: (c: PostComment) => void;
  small?: boolean;
}) {
  const { notify, portal } = usePostsContext();
  const del = useDeleteComment();
  const [dialog, setDialog] = useState<null | 'report' | 'delete'>(null);
  const isAuthorOfPost =
    comment.author.kind === post.author.kind &&
    comment.author.id === post.author.id &&
    post.author.kind !== 'sinnapi';
  const held = comment.status !== 'published';

  return (
    <Box sx={{ display: 'flex', gap: 1.25 }}>
      <PostAvatar author={comment.author} size={small ? 30 : 36} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          sx={(t) => ({
            borderRadius: 3.5,
            px: 1.5,
            py: 1,
            bgcolor: held ? t.palette.warning.lightest : t.palette.action.hover,
            border: held ? `1px solid ${t.palette.warning.lighter}` : 'none',
          })}
        >
          <Typography sx={{ fontWeight: 700 }}>
            {comment.viewer.is_mine ? 'You' : comment.author.name}
            {isAuthorOfPost && (
              <Typography component="span" variant="body2" color="primary" sx={{ fontWeight: 600 }}>
                {' '}
                · Author
              </Typography>
            )}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {comment.body}
          </Typography>
        </Box>
        {held && comment.viewer.is_mine && (
          <Typography variant="body2" sx={{ color: 'warning.dark', px: 1, pt: 0.5 }}>
            {heldExplanation(comment.held_reasons)}
          </Typography>
        )}
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            alignItems: 'center',
            px: 1,
            color: 'text.secondary',
            fontSize: 14,
          }}
        >
          <time dateTime={comment.created_at} title={fullTime(comment.created_at)}>
            {shortTime(comment.created_at)}
          </time>
          {canReply && !held && (
            <Button
              size="small"
              onClick={() => onReply(comment)}
              sx={{ minWidth: 0, fontWeight: 700, color: 'text.secondary' }}
            >
              Reply
            </Button>
          )}
          {!comment.viewer.is_mine && !held && portal !== 'admin' && (
            <Button
              size="small"
              onClick={() => setDialog('report')}
              sx={{ minWidth: 0, color: 'text.secondary' }}
            >
              Report
            </Button>
          )}
          {comment.viewer.can_delete && (
            <Button
              size="small"
              onClick={() => setDialog('delete')}
              sx={{ minWidth: 0, color: 'text.secondary' }}
            >
              Delete
            </Button>
          )}
        </Box>
      </Box>
      {dialog === 'report' && (
        <ReportDialog open target="comment" id={comment.id} onClose={() => setDialog(null)} />
      )}
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Delete this comment?"
        confirmLabel="Delete"
        destructive
        loading={del.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          del.mutate(comment, {
            onSuccess: () => {
              notify.success('Comment deleted.');
              setDialog(null);
            },
            onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)),
          })
        }
      />
    </Box>
  );
}
