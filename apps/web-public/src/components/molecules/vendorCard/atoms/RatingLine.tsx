import { Rating, Stack, Typography } from '@sinnapi/ui/atoms';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';

/**
 * A vendor's rating as cards show it. Stars only once there is something to
 * average — five empty stars and "(0)" read as a bad rating, not a new vendor —
 * otherwise a gold "New on Sinnapi" mark.
 */
export default function RatingLine({ avg, count }: { avg: number; count: number }) {
  if (count > 0) {
    return (
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }}>
        <Rating value={avg} precision={0.5} size="small" readOnly />
        <Typography variant="caption" color="text.secondary">
          {avg.toFixed(1)} · {count} {count === 1 ? 'review' : 'reviews'}
        </Typography>
      </Stack>
    );
  }
  return (
    <Stack
      direction="row"
      spacing={0.5}
      alignItems="center"
      sx={{
        mt: 1,
        color: 'secondary.dark',
        '[data-mui-color-scheme="dark"] &': { color: 'secondary.main' },
      }}
    >
      <AutoAwesomeRounded sx={{ fontSize: 15 }} />
      <Typography variant="caption" sx={{ fontWeight: 600, color: 'inherit' }}>
        New on Sinnapi
      </Typography>
    </Stack>
  );
}
