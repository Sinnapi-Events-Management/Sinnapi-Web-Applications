import { IconButton, Tooltip, alpha } from '@sinnapi/ui';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';

type Props = {
  vendorName: string;
  saved: boolean;
  onToggle: () => void;
};

/** Conventional "saved" red, as on every marketplace heart. */
const HEART = '#E11D48';

/**
 * The heart on a card's cover. A private shortlist, separate from Follow
 * (user's call, 2026-12-20): saving sends no posts and no notifications.
 * `aria-pressed` makes it a real toggle for screen readers.
 */
export default function SaveButton({ vendorName, saved, onToggle }: Props) {
  const label = saved ? `Remove ${vendorName} from saved` : `Save ${vendorName}`;
  return (
    <Tooltip title={saved ? 'Saved' : 'Save'}>
      <IconButton
        aria-label={label}
        aria-pressed={saved}
        onClick={onToggle}
        size="small"
        sx={{
          position: 'relative',
          zIndex: 2,
          width: 36,
          height: 36,
          bgcolor: (t) => alpha(t.palette.common.white, 0.92),
          color: saved ? HEART : 'grey.800',
          boxShadow: '0 1px 4px rgba(0,0,0,.18)',
          transition: 'transform .15s ease, background-color .15s ease',
          '&:hover': { bgcolor: 'common.white', transform: 'scale(1.08)' },
          '&:active': { transform: 'scale(.92)' },
        }}
      >
        {saved ? <FavoriteRounded fontSize="small" /> : <FavoriteBorderRounded fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}
