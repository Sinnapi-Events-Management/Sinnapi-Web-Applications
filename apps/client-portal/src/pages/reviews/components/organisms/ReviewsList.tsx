import { Box, Paper, Skeleton, Stack } from '@sinnapi/ui';
import type { ReviewsPage } from '../../hooks/useReviews';
import { reviewRowStatus } from '../../schema';
import ReviewQueueCard from '../molecules/ReviewQueueCard';

type Props = Pick<
  ReviewsPage,
  | 'visible'
  | 'held'
  | 'saved'
  | 'busyId'
  | 'rowError'
  | 'changingId'
  | 'rate'
  | 'open'
  | 'startChange'
  | 'cancelChange'
>;

/** The cards for the current tab, search and sort, in one column. */
export default function ReviewsList({
  visible,
  held,
  saved,
  busyId,
  rowError,
  changingId,
  rate,
  open,
  startChange,
  cancelChange,
}: Props) {
  return (
    <Stack component="section" aria-label="Ratings" spacing={1.5}>
      {visible.map((row) => (
        <ReviewQueueCard
          key={row.booking_id}
          row={row}
          status={reviewRowStatus(row, held.includes(row.booking_id))}
          isChanging={changingId === row.booking_id}
          onRate={rate}
          onAddWords={open}
          onStartChange={startChange}
          onCancelChange={cancelChange}
          isSaving={busyId === row.booking_id}
          justSaved={saved.includes(row.booking_id)}
          error={rowError?.bookingId === row.booking_id ? rowError.message : null}
        />
      ))}
    </Stack>
  );
}

/** The page's shape while the queue loads: summary strip, tabs, three cards. */
export function ReviewsSkeleton() {
  return (
    <Stack spacing={{ xs: 2.5, md: 3 }}>
      <Skeleton variant="rounded" height={112} sx={{ borderRadius: 3 }} />
      <Skeleton variant="rounded" height={40} width="60%" />
      <Stack spacing={1.5}>
        {[0, 1, 2].map((i) => (
          <Paper key={i} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
            <Stack direction="row" spacing={1.5}>
              <Skeleton variant="circular" width={48} height={48} />
              <Box sx={{ flex: 1 }}>
                <Skeleton width="45%" height={24} />
                <Skeleton width="65%" />
                <Skeleton width={220} height={44} sx={{ mt: 1 }} />
              </Box>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}
