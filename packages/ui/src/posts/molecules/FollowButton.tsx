'use client';
import { Button } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { GOLD_TONE } from '../atoms/goldTone';
import { postButtonSx } from '../atoms/postButtonSx';
import { usePostsContext } from '../PostsProvider';
import { useFollow } from '../hooks/postsApi';
import { POST_ERRORS } from '../schema/copy';

export type FollowButtonProps = {
  kind: 'person' | 'vendor';
  id: string;
  following: boolean;
  name: string;
  size?: 'small' | 'medium';
  /** `link`: inline gold text after a name (post header). `pill`: a button. */
  look?: 'pill' | 'link';
};

const linkSx = {
  position: 'relative',
  p: 0,
  minWidth: 0,
  minHeight: 0,
  height: 'auto',
  fontSize: '1.05rem',
  fontWeight: 700,
  lineHeight: 1.25,
  color: 'secondary.dark',
  '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
  // Invisible padding so the short word is still a 44px tap target.
  '&::after': { content: '""', position: 'absolute', inset: '-12px -8px' },
} as const;

/**
 * Not following: a gold outline with deep-bronze text (7:1), an invitation.
 * Following: a neutral grey outline with a check, a settled state. Neither is
 * solid, so a page's one filled gold button (Request quote) stays the clear
 * primary action. LinkedIn and X do the same.
 */
const followSx = {
  color: GOLD_TONE.light.fg,
  borderColor: 'secondary.main',
  '&:hover': { borderColor: 'secondary.dark', bgcolor: GOLD_TONE.light.bg },
  '[data-mui-color-scheme="dark"] &': { color: GOLD_TONE.dark.fg },
} as const;

const followingSx = {
  color: 'text.primary',
  borderColor: 'divider',
  '&:hover': { borderColor: 'text.secondary', bgcolor: 'action.hover' },
} as const;

/** Follow / Following toggle. A person and their business are separate targets. */
export function FollowButton({
  kind,
  id,
  following,
  name,
  size = 'small',
  look = 'pill',
}: FollowButtonProps) {
  const { notify } = usePostsContext();
  const follow = useFollow();
  const pill = look === 'pill';
  return (
    <Button
      size={size}
      variant={pill ? 'outlined' : 'text'}
      color="secondary"
      disableElevation
      disableRipple={!pill}
      startIcon={pill && following ? <CheckIcon aria-hidden /> : undefined}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${name}` : `Follow ${name}`}
      disabled={follow.isPending}
      onClick={() =>
        follow.mutate(
          { kind, id, follow: !following },
          { onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)) },
        )
      }
      sx={
        pill
          ? {
              ...postButtonSx(size === 'medium' ? 'md' : 'sm'),
              ...(following ? followingSx : followSx),
            }
          : linkSx
      }
    >
      {following ? 'Following' : 'Follow'}
    </Button>
  );
}
