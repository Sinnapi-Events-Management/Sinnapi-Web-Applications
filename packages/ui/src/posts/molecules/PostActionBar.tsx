'use client';
import { useState } from 'react';
import { Box, Button, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import RepeatIcon from '@mui/icons-material/Repeat';
import EditNoteIcon from '@mui/icons-material/EditNote';
import IosShareIcon from '@mui/icons-material/IosShare';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import { useToggleLike, useToggleRepost } from '../hooks/postsApi';
import { POST_ERRORS } from '../schema/copy';
import type { Post } from '../types';

const actionSx = {
  minHeight: 44,
  px: 1.5,
  color: 'text.secondary',
  fontWeight: 600,
  fontSize: '1rem',
  borderRadius: 2,
} as const;

/**
 * Like, comment, repost, share. Likes are optimistic (the heart turns red
 * before the server answers) and roll back if it refuses.
 */
export function PostActionBar({
  post,
  onComment,
  onQuote,
  onShare,
}: {
  post: Post;
  onComment: () => void;
  onQuote: () => void;
  onShare: () => void;
}) {
  const { notify, portal } = usePostsContext();
  const like = useToggleLike();
  const repost = useToggleRepost();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const live = post.status === 'published';
  const canRepost = live && portal !== 'admin';

  const onError = (e: unknown) => notify.error(rpcErrorMessage(e, POST_ERRORS));

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        borderTop: 1,
        borderColor: 'divider',
        pt: 0.25,
        mx: -1,
      }}
    >
      <Button
        sx={{ ...actionSx, ...(post.viewer.liked ? { color: 'error.main' } : null) }}
        startIcon={post.viewer.liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
        aria-pressed={post.viewer.liked}
        aria-label={`${post.viewer.liked ? 'Unlike' : 'Like'}. ${post.counts.likes} likes`}
        disabled={!live}
        onClick={() => like.mutate(post, { onError })}
      >
        {post.counts.likes}
      </Button>
      <Button
        sx={actionSx}
        startIcon={<ChatBubbleOutlineIcon />}
        aria-label={`Comments. ${post.counts.comments} comments`}
        onClick={onComment}
      >
        {post.counts.comments}
      </Button>
      <Button
        sx={{ ...actionSx, ...(post.viewer.reposted ? { color: 'success.main' } : null) }}
        startIcon={<RepeatIcon />}
        aria-label={`Repost. ${post.counts.reposts} reposts`}
        aria-haspopup="menu"
        disabled={!canRepost}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        {post.counts.reposts}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            repost.mutate(post, {
              onSuccess: (r) => notify.success(r.reposted ? 'Reposted.' : 'Repost removed.'),
              onError,
            });
          }}
        >
          <ListItemIcon>
            <RepeatIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{post.viewer.reposted ? 'Undo repost' : 'Repost'}</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onQuote();
          }}
        >
          <ListItemIcon>
            <EditNoteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Repost with your thoughts</ListItemText>
        </MenuItem>
      </Menu>
      <Button sx={actionSx} startIcon={<IosShareIcon />} disabled={!live} onClick={onShare}>
        Share
      </Button>
    </Box>
  );
}
