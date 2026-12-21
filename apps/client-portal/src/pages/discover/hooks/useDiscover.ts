import { useMemo, useState } from 'react';
import {
  useVendorSearch,
  useVendorFacetCounts,
  useFilterRefData,
  useFeaturedVendors,
} from '@/hooks/queries';
import { useSearchTerm } from '@sinnapi/ui/router';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { VendorSearchFilters } from '@/lib/types';
import { useVendorFilters } from './useVendorFilters';
import { useVendorCardActions } from './useVendorCardActions';
import { DEFAULT_SORT, FEATURED_RAIL_LIMIT, type FilterOption } from '../schema/filters';

/**
 * How long a facet change waits before it reaches the server.
 *
 * Short by design, and applied to the *request* rather than the control: a
 * pill, a radio or a removed chip updates the URL and the controls instantly,
 * so nothing about the page feels delayed. What the window buys is coalescing
 * a burst — clearing three chips in a row — into one grid query and one
 * facet-count query instead of six.
 */
const FILTER_DEBOUNCE_MS = 200;

/**
 * Discover's data and state, composed from the smaller hooks that each own one
 * concern: the debounced search term, the URL-mirrored filters, the card
 * actions (save, quick quote), and the reads (grid page, facet counts,
 * dropdown options, featured rail).
 *
 * This stays a thin coordinator — its real work is shaping the one filter
 * object the grid and the counts share, and deciding when the Featured rail
 * shows (and so when the grid must leave featured vendors out).
 */
export function useDiscover() {
  const search = useSearchTerm();

  const refData = useFilterRefData();
  const categories = useMemo<FilterOption[]>(
    () => (refData.data?.categories ?? []).map((row) => ({ value: row.key, label: row.name })),
    [refData.data],
  );
  const regions = useMemo<FilterOption[]>(
    () => (refData.data?.regions ?? []).map((row) => ({ value: row.key, label: row.name })),
    [refData.data],
  );

  // Both lists are memoised above, so the filter hook's derived state — and the
  // query key built from it — stay stable between renders.
  const filters = useVendorFilters({ category: categories, region: regions });

  // The two debounces are applied separately, then combined — stacking them
  // would make a search wait out both windows for no reason. `search.query` is
  // already debounced by `useSearchTerm`; only the filters are delayed here.
  const debouncedFilters = useDebouncedValue(filters.query, FILTER_DEBOUNCE_MS);

  const isFiltered = Boolean(search.query) || filters.isActive;

  /**
   * The Featured rail leads an untouched page only: once a client searches,
   * filters or picks a sort, they've asked for a specific list and a rail of
   * other vendors above it is noise. While it shows, the grid leaves featured
   * vendors out (as web-public does) so nobody appears twice.
   */
  const featured = useFeaturedVendors(FEATURED_RAIL_LIMIT);
  // If the rail itself failed, the grid must not hide the vendors it was
  // meant to show — they would vanish from the page altogether.
  const showFeatured = !isFiltered && filters.sort === DEFAULT_SORT && !featured.isError;

  const query = useMemo<VendorSearchFilters>(
    () => ({
      q: search.query,
      ...debouncedFilters,
      excludeFeatured: showFeatured || undefined,
    }),
    [search.query, debouncedFilters, showFeatured],
  );

  const grid = useVendorSearch(query);
  const facets = useVendorFacetCounts(query);
  const cardActions = useVendorCardActions();

  const [filtersOpen, setFiltersOpen] = useState(false);

  const vendors = useMemo(
    () => grid.data?.pages.flatMap((page) => page.vendors) ?? [],
    [grid.data],
  );

  // Size of the filtered set, not of this page — drives the "N of M" copy.
  const total = grid.data?.pages[0]?.total ?? 0;

  const featuredVendors = showFeatured ? (featured.data ?? []) : [];

  return {
    search,
    filters,
    options: { categories, regions },
    facetCounts: facets.data,
    vendors,
    total,
    featured: {
      vendors: featuredVendors,
      isLoading: showFeatured && featured.isPending,
    },
    cardActions,
    filtersDrawer: {
      open: filtersOpen,
      show: () => setFiltersOpen(true),
      hide: () => setFiltersOpen(false),
    },
    error: grid.error,
    /** No page at all yet: render skeletons rather than an empty grid. */
    isLoading: grid.isPending,
    /**
     * Holding the previous filters' cards while the new ones land. Open debounce
     * windows count: the results on screen are already stale the moment a key is
     * pressed, and saying so then is what keeps the grid from looking frozen.
     */
    isRefreshing:
      search.isPending ||
      filters.query !== debouncedFilters ||
      (grid.isFetching && !grid.isFetchingNextPage && !grid.isPending),
    hasMore: grid.hasNextPage,
    isLoadingMore: grid.isFetchingNextPage,
    loadMore: grid.fetchNextPage,
    /** Distinguishes "no vendors listed" from "none match your filters". */
    isFiltered,
    /** The grid sits under the Featured rail, minus the vendors it shows. */
    isBelowFeatured: featuredVendors.length > 0,
  };
}

export type DiscoverState = ReturnType<typeof useDiscover>;
