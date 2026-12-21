import { Box, Alert, LoadMoreResults } from '@sinnapi/ui';
import { EmptyState } from '@sinnapi/ui/router';
import type { VendorSearchCardModel } from '@/lib/types';
import { VENDOR_PAGE_SIZE } from '@/hooks/queries';
import MarketplaceCardSkeleton from '@/components/marketplace/atoms/MarketplaceCardSkeleton';
import { MARKETPLACE_GRID_SX } from '@/components/marketplace/schema/cardSx';
import DiscoverVendorCard from '../molecules/DiscoverVendorCard';
import type { VendorCardActions } from '../../hooks/useVendorCardActions';

type DiscoverResultsProps = {
  vendors: VendorSearchCardModel[];
  total: number;
  error: unknown;
  isLoading: boolean;
  isRefreshing: boolean;
  isFiltered: boolean;
  savedOnly: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onClearFilters: () => void;
  actions: VendorCardActions;
};

const GRID_SX = MARKETPLACE_GRID_SX;

/**
 * The grid itself, plus the states around it: first load, error, and no
 * matches. `isRefreshing` dims the current cards rather than swapping them for
 * skeletons, so changing a filter never collapses the page.
 */
export default function DiscoverResults({
  vendors,
  total,
  error,
  isLoading,
  isRefreshing,
  isFiltered,
  savedOnly,
  hasMore,
  isLoadingMore,
  onLoadMore,
  onClearFilters,
  actions,
}: DiscoverResultsProps) {
  if (error) {
    return (
      <Alert severity="error">
        {error instanceof Error ? error.message : 'Could not load vendors.'}
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <Box sx={GRID_SX}>
        {Array.from({ length: VENDOR_PAGE_SIZE }).map((_, index) => (
          <MarketplaceCardSkeleton key={index} />
        ))}
      </Box>
    );
  }

  if (vendors.length === 0) {
    if (savedOnly) {
      return (
        <EmptyState
          title="No saved vendors here yet"
          description="Tap the heart on any vendor to keep them on your shortlist. Saved vendors stay private to you."
          ctaLabel="Browse all vendors"
          onCta={onClearFilters}
        />
      );
    }
    return isFiltered ? (
      <EmptyState
        title="No vendors match those filters"
        description="Try a different search term, or widen the category, location or price filters."
        ctaLabel="Clear filters"
        onCta={onClearFilters}
      />
    ) : (
      <EmptyState
        title="No vendors listed yet"
        description="Approved providers appear here as they join the marketplace."
      />
    );
  }

  return (
    <>
      <Box
        sx={{ ...GRID_SX, opacity: isRefreshing ? 0.55 : 1, transition: 'opacity .15s ease' }}
        aria-busy={isRefreshing}
      >
        {vendors.map((vendor) => (
          <DiscoverVendorCard
            key={vendor.id}
            vendor={vendor}
            saved={actions.isSaved(vendor.id)}
            onToggleSave={actions.toggleSaved}
            onRequestQuote={actions.requestQuote}
          />
        ))}
      </Box>

      <LoadMoreResults
        hasMore={hasMore}
        isLoading={isLoadingMore}
        loaded={vendors.length}
        total={total}
        onLoadMore={onLoadMore}
        noun="vendor"
      />
    </>
  );
}
