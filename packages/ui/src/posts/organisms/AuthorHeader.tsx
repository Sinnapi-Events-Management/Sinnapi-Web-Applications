'use client';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, IconButton, Link, Menu, MenuItem, Skeleton } from '@mui/material';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import { ConfirmDialog } from '../../organisms/ConfirmDialog';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { OfficialBadge } from '../atoms/PostAvatar';
import { postButtonSx } from '../atoms/postButtonSx';
import { FollowButton } from '../molecules/FollowButton';
import { usePostsContext } from '../PostsProvider';
import { useAuthorProfile, useBlock } from '../hooks/postsApi';
import { POST_ERRORS, authorKindLabel, countLabel } from '../schema/copy';
import type { AuthorProfile } from '../types';
import { ProfileBanner, ProfileStat } from './ProfileBanner';

/**
 * The top of an author's page, on the shared ProfileBanner: picture, name,
 * a business's category / city / rating, follower and post counts, and
 * Request quote (the one filled button) / Follow / Block. `onShowFollowers` lets the page switch to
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
    return <Skeleton variant="rounded" height={260} sx={{ borderRadius: 4 }} />;
  if (profile.error || !profile.data) {
    return <Alert severity="info">{rpcErrorMessage(profile.error, POST_ERRORS)}</Alert>;
  }
  const p: AuthorProfile = profile.data;
  const a = p.author;
  const quoteHref =
    a.kind === 'vendor' && !p.viewer.is_me ? (links.requestQuote?.(a) ?? null) : null;
  const canAct = a.kind !== 'sinnapi' && !p.viewer.is_me && portal !== 'admin' && !!a.id;
  const onError = (e: unknown) => notify.error(rpcErrorMessage(e, POST_ERRORS));

  const d = p.details;
  const facts = [
    d?.category ?? authorKindLabel(a),
    d?.city ? (
      <>
        <PlaceOutlinedIcon sx={{ fontSize: 18 }} aria-hidden />
        {d.city}
      </>
    ) : null,
    d?.rating != null ? (
      <>
        <StarRoundedIcon sx={{ fontSize: 18, color: 'secondary.main' }} aria-hidden />
        <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
          {Number(d.rating).toFixed(1)}
        </Box>
        ({countLabel(d.review_count, 'review')})
      </>
    ) : null,
  ];
  const stats = [
    p.follower_count != null ? (
      onShowFollowers ? (
        <Link
          component="button"
          type="button"
          onClick={onShowFollowers}
          underline="hover"
          color="inherit"
          sx={{ font: 'inherit', verticalAlign: 'baseline' }}
        >
          <ProfileStat value={p.follower_count} one="follower" />
        </Link>
      ) : (
        <ProfileStat value={p.follower_count} one="follower" />
      )
    ) : null,
    p.following_count != null ? (
      <ProfileStat value={p.following_count} one="following" many="following" />
    ) : null,
    <ProfileStat key="posts" value={p.post_count} one="post" />,
  ];

  return (
    <>
      <ProfileBanner
        author={a}
        badge={a.official ? <OfficialBadge /> : undefined}
        facts={facts}
        stats={stats}
        actions={
          canAct || quoteHref ? (
            <>
              {quoteHref && !p.viewer.blocked && (
                <Button
                  component={RouterLink}
                  to={quoteHref}
                  variant="contained"
                  disableElevation
                  startIcon={<RequestQuoteOutlinedIcon aria-hidden />}
                  sx={postButtonSx('md')}
                >
                  Request quote
                </Button>
              )}
              {canAct && !p.viewer.blocked && (
                <FollowButton
                  kind={a.kind as 'person' | 'vendor'}
                  id={a.id as string}
                  following={p.viewer.following}
                  name={a.name}
                  size="medium"
                />
              )}
              {canAct && (
                <>
                  <IconButton
                    aria-label={`More options for ${a.name}`}
                    aria-haspopup="menu"
                    onClick={(e) => setAnchor(e.currentTarget)}
                    sx={{ width: 38, height: 38, border: 1, borderColor: 'divider' }}
                  >
                    <MoreHorizIcon fontSize="small" />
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
            </>
          ) : undefined
        }
      >
        {p.viewer.blocked ? (
          <Alert severity="info">
            You blocked this account. You won’t see each other’s posts or comments.
          </Alert>
        ) : undefined}
      </ProfileBanner>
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
    </>
  );
}
