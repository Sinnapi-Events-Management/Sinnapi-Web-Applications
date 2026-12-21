import { Box, Paper, Skeleton, Stack } from '@sinnapi/ui';
import type { ReviewRow } from '../../schema';
import ReviewCard from '../molecules/ReviewCard';

/**
 * The reviews themselves, as a single column. One column at every width on
 * purpose: a review is prose with a reply under it, and prose in a two-up grid
 * either wraps every few words or floats in white space. The list is a queue
 * worked top to bottom.
 */
export default function ReviewsList({ rows }: { rows: ReviewRow[] }) {
  return (
    <Stack component="section" aria-label="Reviews" spacing={1.5}>
      {rows.map((row) => (
        <ReviewCard key={row.id} row={row} />
      ))}
    </Stack>
  );
}

/** The page's shape while reviews load: rail, tabs, three cards. */
export function ReviewsSkeleton() {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 2.5, lg: 3 },
        gridTemplateColumns: { xs: '1fr', lg: '300px minmax(0, 1fr)' },
        alignItems: 'start',
      }}
    >
      <Skeleton variant="rounded" sx={{ borderRadius: 3, height: { xs: 120, lg: 360 } }} />
      <Stack spacing={1.5}>
        <Skeleton variant="rounded" height={40} width="60%" />
        {[0, 1, 2].map((i) => (
          <Paper key={i} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
            <Stack direction="row" spacing={1.5}>
              <Skeleton variant="circular" width={44} height={44} />
              <Box sx={{ flex: 1 }}>
                <Skeleton width="40%" height={24} />
                <Skeleton width="55%" />
                <Skeleton width="90%" sx={{ mt: 1.5 }} />
                <Skeleton width="70%" />
                <Skeleton width={110} height={40} sx={{ mt: 1 }} />
              </Box>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}
