import { Box, Stack, Typography } from '@sinnapi/ui';
import StarRounded from '@mui/icons-material/StarRounded';
import { goldToneSx } from '@sinnapi/ui/tokens';

type Props = { avg: number; count: number };

/**
 * "★ 4.5 (12 reviews)" — or a "New" tag for a vendor nobody has reviewed yet.
 * Five empty grey stars read as "rated zero", which is a worse thing to say
 * about a vendor than the truth, which is "not rated yet".
 */
export default function RatingSummary({ avg, count }: Props) {
  if (!count) {
    return (
      <Box
        component="span"
        sx={{
          ...goldToneSx,
          display: 'inline-block',
          alignSelf: 'flex-start',
          px: 0.875,
          py: 0.125,
          borderRadius: 1,
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 0.3,
        }}
      >
        New
      </Box>
    );
  }
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <StarRounded sx={{ fontSize: 18, color: '#E0A100' }} aria-hidden />
      <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'lining-nums' }}>
        {avg.toFixed(1)}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: 'lining-nums' }}>
        ({count} {count === 1 ? 'review' : 'reviews'})
      </Typography>
    </Stack>
  );
}
