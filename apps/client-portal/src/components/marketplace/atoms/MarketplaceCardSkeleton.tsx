import { Card, Skeleton, Box, Stack } from '@sinnapi/ui';

/**
 * Placeholder in the shape of a marketplace card (Discover vendor, Offers offer) — 16:10 cover, then name,
 * meta, rating and the price/action footer — so the first paint doesn't
 * reflow the grid the moment data lands.
 */
export default function MarketplaceCardSkeleton() {
  return (
    <Card variant="outlined" sx={{ height: '100%', borderRadius: 3, overflow: 'hidden' }}>
      <Skeleton
        variant="rectangular"
        sx={{ width: '100%', height: 'auto', aspectRatio: '16 / 10' }}
      />
      <Box sx={{ p: 2 }}>
        <Skeleton width="70%" height={28} />
        <Skeleton width="50%" />
        <Skeleton width="35%" />
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 1.5 }}>
          <Skeleton width="40%" height={32} />
          <Skeleton variant="rounded" width={110} height={32} />
        </Stack>
      </Box>
    </Card>
  );
}
