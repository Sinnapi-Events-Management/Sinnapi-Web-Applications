'use client';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import RepeatIcon from '@mui/icons-material/Repeat';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CommentsDisabledIcon from '@mui/icons-material/CommentsDisabled';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import LinkIcon from '@mui/icons-material/Link';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import BlockIcon from '@mui/icons-material/Block';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { ConfirmDialog } from '../../organisms/ConfirmDialog';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import {
  useBlock,
  useDeletePost,
  usePostingStatus,
  useSetCommentsEnabled,
} from '../hooks/postsApi';
import { POST_ERRORS } from '../schema/copy';
import { postButtonSx } from '../atoms/postButtonSx';
import { FollowButton } from '../molecules/FollowButton';
import { PostActionBar } from '../molecules/PostActionBar';
import { PostHeader } from '../molecules/PostHeader';
import { PostMediaGrid } from '../molecules/PostMediaGrid';
import { PostStatusNotice } from '../molecules/PostStatusNotice';
import { QuotedPost } from '../molecules/QuotedPost';
import { PostComposerDialog } from './PostComposerDialog';
import { ReportDialog } from './ReportDialog';
import { ShareDialog } from './ShareDialog';
import { isUnavailable, type Post } from '../types';

export type PostCardProps = {
  post: Post;
  /** Position in a role="feed" list (1-based). Omit outside a feed. */
  posInSet?: number;
  /** Defaults to opening the post's own page. */
  onComment?: () => void;
};

/**
 * One post as an `<article>`. A plain repost renders the original with a
 * "<name> reposted" line above it, so the actions act on the original.
 */
export function PostCard({ post, posInSet, onComment }: PostCardProps) {
  if (post.kind === 'repost') {
    if (!post.original || isUnavailable(post.original)) return null;
    return (
      <PostArticle
        post={post.original}
        repostedBy={post.viewer.is_mine ? 'You' : post.author.name}
        posInSet={posInSet}
        onComment={onComment}
      />
    );
  }
  return <PostArticle post={post} posInSet={posInSet} onComment={onComment} />;
}

function PostArticle({
  post,
  repostedBy,
  posInSet,
  onComment,
}: PostCardProps & { repostedBy?: string }) {
  const { links, notify, portal } = usePostsContext();
  const navigate = useNavigate();
  const status = usePostingStatus();
  const del = useDeletePost();
  const toggleComments = useSetCommentsEnabled();
  const block = useBlock();

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [dialog, setDialog] = useState<
    null | 'report' | 'share' | 'quote' | 'edit' | 'delete' | 'block'
  >(null);

  const mine = post.viewer.is_mine;
  const live = post.status === 'published';
  const author = post.author;
  const followable = !mine && author.kind !== 'sinnapi' && !!author.id && portal !== 'admin';
  const quoteHref =
    author.kind === 'vendor' && !mine ? (links.requestQuote?.(author) ?? null) : null;
  const authorHref = links.author(author);
  const viewProfileHref = author.kind === 'vendor' && !mine ? authorHref : null;
  const onError = (e: unknown) => notify.error(rpcErrorMessage(e, POST_ERRORS));
  const comment = onComment ?? (() => navigate(`${links.post(post.id)}#comments`));
  const close = () => setDialog(null);
  const labelId = `post-${post.id}-author`;

  return (
    <Paper
      component="article"
      variant="outlined"
      tabIndex={posInSet ? 0 : undefined}
      aria-posinset={posInSet}
      aria-setsize={posInSet ? -1 : undefined}
      aria-labelledby={labelId}
      sx={{
        borderRadius: 3.5,
        p: { xs: 1.75, sm: 2.25 },
        pb: 0.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      {repostedBy && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontWeight: 600 }}
        >
          <RepeatIcon fontSize="small" aria-hidden /> {repostedBy} reposted
        </Typography>
      )}
      {mine && (
        <PostStatusNotice
          status={post.status}
          heldReasons={post.held_reasons}
          statusReason={post.status_reason}
          canEdit={post.viewer.can_edit}
          editMinutes={status.data?.edit_window_minutes}
        />
      )}

      <Box>
        <PostHeader
          nameId={labelId}
          author={author}
          at={post.published_at ?? post.created_at}
          edited={!!post.edited_at}
          category={post.category}
          postHref={links.post(post.id)}
          follow={
            followable && !post.viewer.following_author ? (
              <FollowButton
                kind={author.kind as 'person' | 'vendor'}
                id={author.id as string}
                following={false}
                name={author.name}
                look="link"
              />
            ) : null
          }
          action={
            quoteHref ? (
              <Button
                component={RouterLink}
                to={quoteHref}
                size="small"
                variant="contained"
                disableElevation
                startIcon={<RequestQuoteOutlinedIcon aria-hidden />}
                aria-label={`Request a quote from ${author.name}`}
                sx={{
                  ...postButtonSx('sm'),
                  // Phones: drop the icon so the name keeps its room.
                  '& .MuiButton-startIcon': {
                    display: { xs: 'none', sm: 'inherit' },
                    mr: 0.75,
                    ml: -0.25,
                  },
                }}
              >
                Request quote
              </Button>
            ) : null
          }
          menu={
            <IconButton
              aria-label="More options for this post"
              aria-haspopup="menu"
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <MoreHorizIcon />
            </IconButton>
          }
        />
      </Box>

      {post.body && (
        <Typography
          sx={{
            fontSize: '1.15rem',
            lineHeight: 1.45,
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
          }}
        >
          {post.body}
        </Typography>
      )}
      <PostMediaGrid media={post.media} embedUrl={post.embed_url} authorName={author.name} />
      {post.kind === 'quote' && <QuotedPost original={post.original} />}

      <PostActionBar
        post={post}
        onComment={comment}
        onQuote={() => setDialog('quote')}
        onShare={() => setDialog('share')}
      />

      <Menu
        anchorEl={menuAnchor}
        open={!!menuAnchor}
        onClose={() => setMenuAnchor(null)}
        onClick={() => setMenuAnchor(null)}
      >
        {viewProfileHref && (
          <MenuItem component={RouterLink} to={viewProfileHref}>
            <ListItemIcon>
              <StorefrontOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>View profile</ListItemText>
          </MenuItem>
        )}
        {mine && post.viewer.can_edit && (
          <MenuItem onClick={() => setDialog('edit')}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MenuItem>
        )}
        {mine && (
          <MenuItem
            onClick={() =>
              toggleComments.mutate(
                { id: post.id, enabled: !post.comments_enabled },
                {
                  onSuccess: () =>
                    notify.success(
                      post.comments_enabled ? 'Comments turned off.' : 'Comments turned on.',
                    ),
                  onError,
                },
              )
            }
          >
            <ListItemIcon>
              {post.comments_enabled ? (
                <CommentsDisabledIcon fontSize="small" />
              ) : (
                <ChatBubbleOutlineIcon fontSize="small" />
              )}
            </ListItemIcon>
            <ListItemText>
              {post.comments_enabled ? 'Turn off comments' : 'Turn on comments'}
            </ListItemText>
          </MenuItem>
        )}
        {live && (
          <MenuItem
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(links.shareUrl(post.id));
                notify.success('Link copied.');
              } catch {
                notify.error('Could not copy the link.');
              }
            }}
          >
            <ListItemIcon>
              <LinkIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Copy link</ListItemText>
          </MenuItem>
        )}
        {!mine && live && portal !== 'admin' && (
          <MenuItem onClick={() => setDialog('report')}>
            <ListItemIcon>
              <FlagOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Report post</ListItemText>
          </MenuItem>
        )}
        {followable && (
          <MenuItem onClick={() => setDialog('block')}>
            <ListItemIcon>
              <BlockIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Block {author.name}</ListItemText>
          </MenuItem>
        )}
        {mine && (
          <MenuItem onClick={() => setDialog('delete')} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <DeleteOutlineIcon fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
        )}
      </Menu>

      {dialog === 'report' && <ReportDialog open target="post" id={post.id} onClose={close} />}
      {dialog === 'share' && (
        <ShareDialog
          open
          post={post}
          onClose={close}
          onQuote={portal === 'admin' ? undefined : () => setDialog('quote')}
        />
      )}
      {dialog === 'quote' && (
        <PostComposerDialog open mode={{ kind: 'quote', post }} onClose={close} />
      )}
      {dialog === 'edit' && (
        <PostComposerDialog open mode={{ kind: 'edit', post }} onClose={close} />
      )}
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Delete this post?"
        description="It will be removed for everyone. This can’t be undone."
        confirmLabel="Delete"
        destructive
        loading={del.isPending}
        onCancel={close}
        onConfirm={() =>
          del.mutate(post.id, {
            onSuccess: () => {
              notify.success('Post deleted.');
              close();
            },
            onError,
          })
        }
      />
      <ConfirmDialog
        open={dialog === 'block'}
        title={`Block ${author.name}?`}
        description="You won’t see each other’s posts or comments, and any follows between you are removed. They are not told. You can unblock them in Settings."
        confirmLabel="Block"
        destructive
        loading={block.isPending}
        onCancel={close}
        onConfirm={() =>
          block.mutate(
            { kind: author.kind as 'person' | 'vendor', id: author.id as string },
            {
              onSuccess: () => {
                notify.success(`${author.name} is blocked.`);
                close();
              },
              onError,
            },
          )
        }
      />
    </Paper>
  );
}
