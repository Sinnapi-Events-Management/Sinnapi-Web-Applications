'use client';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Link, Paper, Typography } from '@mui/material';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { PostAvatar } from '../atoms/PostAvatar';
import { FollowButton } from '../molecules/FollowButton';
import { usePostsContext } from '../PostsProvider';
import { useBlock, useFollowers, useFollowing, useMyBlocks } from '../hooks/postsApi';
import { POST_ERRORS, authorKindLabel, shortTime } from '../schema/copy';
import type { FollowRow } from '../types';

/** Followers of a person or business, or the people/businesses a person follows. */
export function FollowList(
  props:
    | { mode: 'followers'; kind: 'person' | 'vendor'; id: string }
    | { mode: 'following'; profileId: string },
) {
  const followers = useFollowers(
    props.mode === 'followers' ? props.kind : 'person',
    props.mode === 'followers' ? props.id : '',
    props.mode === 'followers',
  );
  const following = useFollowing(
    props.mode === 'following' ? props.profileId : '',
    props.mode === 'following',
  );
  const q = props.mode === 'followers' ? followers : following;
  const rows = q.data?.pages.flat() ?? [];

  if (q.isLoading) return <Typography color="text.secondary">Loading…</Typography>;
  if (q.error) return <Alert severity="error">{rpcErrorMessage(q.error, POST_ERRORS)}</Alert>;
  if (rows.length === 0) {
    return (
      <Typography color="text.secondary">
        {props.mode === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
      </Typography>
    );
  }
  return (
    <Paper variant="outlined" sx={{ borderRadius: 3.5 }}>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rows.map((row) => (
          <FollowRowItem key={`${row.author.kind}:${row.author.id}`} row={row} />
        ))}
      </Box>
      {q.hasNextPage && (
        <Box sx={{ p: 1.5, textAlign: 'center' }}>
          <Button onClick={() => void q.fetchNextPage()} disabled={q.isFetchingNextPage}>
            Show more
          </Button>
        </Box>
      )}
    </Paper>
  );
}

function FollowRowItem({ row }: { row: FollowRow }) {
  const { links, viewerId, portal } = usePostsContext();
  const a = row.author;
  const href = links.author(a);
  const isMe = a.kind === 'person' && a.id === viewerId;
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <PostAvatar author={a} size={40} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {href ? (
          <Link
            component={RouterLink}
            to={href}
            underline="hover"
            color="text.primary"
            sx={{ fontWeight: 700 }}
          >
            {a.name}
          </Link>
        ) : (
          <Typography sx={{ fontWeight: 700 }}>{a.name}</Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          {authorKindLabel(a)} · since {shortTime(row.followed_at)}
        </Typography>
      </Box>
      {!isMe && a.id && a.kind !== 'sinnapi' && portal !== 'admin' && (
        <FollowButton kind={a.kind} id={a.id} following={row.viewer_following} name={a.name} />
      )}
    </Box>
  );
}

/** Settings → Blocked accounts. */
export function BlockedAccountsList() {
  const { notify } = usePostsContext();
  const blocks = useMyBlocks();
  const unblock = useBlock();
  const rows = blocks.data ?? [];
  if (blocks.isLoading) return <Typography color="text.secondary">Loading…</Typography>;
  if (rows.length === 0)
    return <Typography color="text.secondary">You haven’t blocked anyone.</Typography>;
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1 }}
    >
      {rows.map((r) => (
        <Box
          component="li"
          key={r.profile_id}
          sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
        >
          <PostAvatar
            author={{
              kind: 'person',
              id: r.profile_id,
              name: r.name,
              avatar_url: r.avatar_url,
              slug: null,
              official: false,
            }}
            size={36}
          />
          <Typography sx={{ flex: 1, fontWeight: 600 }}>{r.name}</Typography>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            disabled={unblock.isPending}
            onClick={() =>
              unblock.mutate(
                { unblockProfileId: r.profile_id },
                {
                  onSuccess: () => notify.success(`${r.name} is unblocked.`),
                  onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)),
                },
              )
            }
          >
            Unblock
          </Button>
        </Box>
      ))}
    </Box>
  );
}
