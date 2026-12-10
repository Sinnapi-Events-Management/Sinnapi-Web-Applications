'use client';
import { Button } from '@mui/material';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import { useFollow } from '../hooks/postsApi';
import { POST_ERRORS } from '../schema/copy';

export type FollowButtonProps = {
  kind: 'person' | 'vendor';
  id: string;
  following: boolean;
  name: string;
  size?: 'small' | 'medium';
};

/** Follow / Following toggle. A person and their business are separate targets. */
export function FollowButton({ kind, id, following, name, size = 'small' }: FollowButtonProps) {
  const { notify } = usePostsContext();
  const follow = useFollow();
  return (
    <Button
      size={size}
      variant={following ? 'contained' : 'outlined'}
      color="secondary"
      disableElevation
      aria-pressed={following}
      aria-label={following ? `Unfollow ${name}` : `Follow ${name}`}
      disabled={follow.isPending}
      onClick={() =>
        follow.mutate(
          { kind, id, follow: !following },
          { onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)) },
        )
      }
      sx={{ borderRadius: 999, minHeight: 36, px: 2, fontWeight: 700, flex: 'none' }}
    >
      {following ? 'Following' : 'Follow'}
    </Button>
  );
}
