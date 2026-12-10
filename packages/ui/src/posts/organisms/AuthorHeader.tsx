'use client';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { ConfirmDialog } from '../../organisms/ConfirmDialog';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { OfficialBadge, PostAvatar } from '../atoms/PostAvatar';
import { FollowButton } from '../molecules/FollowButton';
import { usePostsContext } from '../PostsProvider';
import { useAuthorProfile, useBlock } from '../hooks/postsApi';
import { POST_ERRORS, authorKindLabel, countLabel } from '../schema/copy';
import type { AuthorProfile } from '../types';

/**
 * The top of an author's page: picture, name, follower and post counts, and
 * Follow / Request quote / Block. `onShowFollowers` lets the page switch to
 * its Followers tab when the count is pressed.
 */
export function AuthorHeader({
  kind,
  id,
  onShowFollowers,
}: {
  kind: 'person' | 'vendor' | 'sinnapi';
  id: string | null;
  onShowFollowers?: () => void;
}) {
  const { links, notify, portal } = usePostsContext();
  const profile = useAuthorProfile(kind, id);
  const block = useBlock();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [confirm, setConfirm] = useState(false);

  if (profile.isLoading)
    return <Skeleton variant="rounded" height={140} sx={{ borderRadius: 4 }} />;
  if (profile.error || !profile.data) {
    return <Alert severity="info">{rpcErrorMessage(profile.error, POST_ERRORS)}</Alert>;
  }
  const p: AuthorProfile = profile.data;
  const a = p.author;
  const quoteHref =
    a.kind === 'vendor' && !p.viewer.is_me ? (links.requestQuote?.(a) ?? null) : null;
  const canAct = a.kind !== 'sinnapi' && !p.viewer.is_me && portal !== 'admin' && !!a.id;
  const onError = (e: unknown) => notify.error(rpcErrorMessage(e, POST_ERRORS));

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 4,
        p: { xs: 2, sm: 3 },
        display: 'flex',
        gap: 2.5,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      <PostAvatar author={a} size={88} />
      <Box sx={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
            {a.name}
          </Typography>
          {a.official && <OfficialBadge />}
        </Box>
        <Typography color="text.secondary">{authorKindLabel(a)}</Typography>
        <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap', mt: 0.5, fontSize: '1.1rem' }}>
          {p.follower_count != null &&
            (onShowFollowers ? (
              <Button
                onClick={onShowFollowers}
                color="inherit"
                sx={{ p: 0, minWidth: 0, fontSize: 'inherit', fontWeight: 400 }}
              >
                <strong>{p.follower_count.toLocaleString('en-UG')}</strong>&nbsp;
                {p.follower_count === 1 ? 'follower' : 'followers'}
              </Button>
            ) : (
              <span>{countLabel(p.follower_count, 'follower')}</span>
            ))}
          {p.following_count != null && (
            <span>{countLabel(p.following_count, 'following', 'following')}</span>
          )}
          <span>{countLabel(p.post_count, 'post')}</span>
        </Box>
      </Box>
      {(canAct || quoteHref) && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          {canAct && !p.viewer.blocked && (
            <FollowButton
              kind={a.kind as 'person' | 'vendor'}
              id={a.id as string}
              following={p.viewer.following}
              name={a.name}
              size="medium"
            />
          )}
          {quoteHref && !p.viewer.blocked && (
            <Button
              component={RouterLink}
              to={quoteHref}
              variant="contained"
              disableElevation
              sx={{ borderRadius: 999, minHeight: 44, px: 2.5 }}
            >
              Request quote
            </Button>
          )}
          {canAct && (
            <>
              <IconButton
                aria-label={`More options for ${a.name}`}
                aria-haspopup="menu"
                onClick={(e) => setAnchor(e.currentTarget)}
                sx={{ border: 1, borderColor: 'divider' }}
              >
                <MoreHorizIcon />
              </IconButton>
              <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
                <MenuItem
                  onClick={() => {
                    setAnchor(null);
                    setConfirm(true);
                  }}
                >
                  {p.viewer.blocked ? `Unblock ${a.name}` : `Block ${a.name}`}
                </MenuItem>
              </Menu>
            </>
          )}
        </Box>
      )}
      {p.viewer.blocked && (
        <Alert severity="info" sx={{ width: '100%' }}>
          You blocked this account. You won’t see each other’s posts or comments.
        </Alert>
      )}
      <ConfirmDialog
        open={confirm}
        title={p.viewer.blocked ? `Unblock ${a.name}?` : `Block ${a.name}?`}
        description={
          p.viewer.blocked
            ? 'You will see each other’s posts and comments again.'
            : 'You won’t see each other’s posts or comments, and any follows between you are removed. They are not told.'
        }
        confirmLabel={p.viewer.blocked ? 'Unblock' : 'Block'}
        destructive={!p.viewer.blocked}
        loading={block.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() =>
          block.mutate(
            { kind: a.kind as 'person' | 'vendor', id: a.id as string, unblock: p.viewer.blocked },
            { onSuccess: () => setConfirm(false), onError },
          )
        }
      />
    </Paper>
  );
}
