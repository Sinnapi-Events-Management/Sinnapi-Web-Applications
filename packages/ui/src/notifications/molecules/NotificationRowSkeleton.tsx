'use client';
import { Box, Stack, Skeleton } from '@mui/material';

/**
 * Placeholder mirroring `<NotificationRow />` — flat, inside the framed list —
 * so the feed doesn't jump on load.
 */
export function NotificationRowSkeleton() {
  return (
    <Stack direction="row" spacing={1.5} sx={{ pl: 2.5, pr: 2, py: 1.75 }}>
      <Skeleton variant="circular" width={40} height={40} sx={{ flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Skeleton variant="text" width="55%" />
          <Box sx={{ flex: 1 }} />
          <Skeleton variant="text" width={44} />
        </Stack>
        <Skeleton variant="text" width="85%" />
        <Skeleton variant="rounded" width={64} height={20} sx={{ mt: 0.75 }} />
      </Box>
    </Stack>
  );
}
