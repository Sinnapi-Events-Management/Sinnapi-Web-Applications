import { Alert, Box, LoadMoreResults } from '@sinnapi/ui';
import { EmptyState } from '@sinnapi/ui/router';
import type { PublicOfferModel } from '@/lib/types';
import { OFFER_PAGE_SIZE } from '@/hooks/queries';
import MarketplaceCardSkeleton from '@/components/marketplace/atoms/MarketplaceCardSkeleton';
import { MARKETPLACE_GRID_SX } from '@/components/marketplace/schema/cardSx';
import OfferDirectoryCard from '../molecules/OfferDirectoryCard';

type Props = {
  offers: PublicOfferModel[];
  total: number;
  error: unknown;
  isLoading: boolean;
  isRefreshing: boolean;
  isFiltered: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onClearFilters: () => void;
  isSaved: (vendorId: string) => boolean;
  onToggleSave: (vendorId: string) => void;
  now: number | undefined;
};

/**
 * The offers grid and its states. Load more (user's choice, 2026-12-20)
 * replaces numbered pages; filters live in the URL, so a shared link still
 * opens on the same list. `isRefreshing` dims the cards rather than swapping
 * them for skeletons.
 */
export default function OffersGrid({
  offers,
  total,
  error,
  isLoading,
  isRefreshing,
  isFiltered,
  hasMore,
  isLoadingMore,
  onLoadMore,
  onClearFilters,
  isSaved,
  onToggleSave,
  now,
}: Props) {
  if (error) {
    return (
      <Alert severity="error">
        {error instanceof Error ? error.message : 'Could not load offers.'}
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <Box sx={MARKETPLACE_GRID_SX}>
        {Array.from({ length: OFFER_PAGE_SIZE }).map((_, index) => (
          <MarketplaceCardSkeleton key={index} />
        ))}
      </Box>
    );
  }

  if (offers.length === 0) {
    return isFiltered ? (
      <EmptyState
        title="No offers match those filters"
        description="Try another category or location, or clear the filters to see everything on offer."
        ctaLabel="Clear filters"
        onCta={onClearFilters}
      />
    ) : (
      <EmptyState
        title="No offers running today"
        description="Campaigns open and close through the season — check back, or browse vendors and ask for a quote."
        ctaLabel="Discover vendors"
        ctaHref="/discover"
      />
    );
  }

  return (
    <>
      <Box
        sx={{
          ...MARKETPLACE_GRID_SX,
          opacity: isRefreshing ? 0.55 : 1,
          transition: 'opacity .15s ease',
        }}
        aria-busy={isRefreshing}
      >
        {offers.map((offer) => (
          <OfferDirectoryCard
            key={offer.discount_id}
            offer={offer}
            saved={isSaved(offer.vendor_id)}
            onToggleSave={onToggleSave}
            now={now}
          />
        ))}
      </Box>
      <LoadMoreResults
        hasMore={hasMore}
        isLoading={isLoadingMore}
        loaded={offers.length}
        total={total}
        onLoadMore={onLoadMore}
        noun="offer"
      />
    </>
  );
}
