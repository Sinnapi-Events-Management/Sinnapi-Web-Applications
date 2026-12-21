import { useMemo, useState } from 'react';
import { useSearchTerm } from '@sinnapi/ui/router';
import {
  useEndingSoonOffers,
  useFilterRefData,
  useOfferCategoryCounts,
  useOfferSearch,
} from '@/hooks/queries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useSavedVendorToggle } from '@/components/marketplace/hooks/useSavedVendorToggle';
import type { MarketplaceOption } from '@/components/marketplace/types';
import { useOfferFilters } from './useOfferFilters';
import {
  DEFAULT_OFFER_SORT,
  ENDING_SOON_DAYS,
  ENDING_SOON_LIMIT,
  OFFER_FILTER_DEBOUNCE_MS,
} from '../schema/offers';

/**
 * The offers directory (redesigned 2026-12-20 to match Discover): search,
 * category pills with counts, location and sort, an "Ending soon" rail on an
 * untouched page, Load more paging, and the saved-vendor heart.
 *
 * A thin coordinator: it shapes the one filter object the grid and the counts
 * share, so a pill's count always describes what the grid would show.
 */
export function useOffers() {
  const search = useSearchTerm();

  const refData = useFilterRefData();
  const categories = refData.data?.categories;
  const regions = refData.data?.regions;
  const filters = useOfferFilters({ categories: categories ?? [], regions: regions ?? [] });

  const categoryOptions = useMemo<MarketplaceOption[]>(
    () => (categories ?? []).map((row) => ({ value: row.key, label: row.name })),
    [categories],
  );
  const regionOptions = useMemo<MarketplaceOption[]>(
    () => (regions ?? []).map((row) => ({ value: row.key, label: row.name })),
    [regions],
  );

  const debounced = useDebouncedValue(filters.query, OFFER_FILTER_DEBOUNCE_MS);
  const query = useMemo(() => ({ search: search.query, ...debounced }), [search.query, debounced]);

  const grid = useOfferSearch(query);
  const counts = useOfferCategoryCounts({ search: search.query, regionId: debounced.regionId });

  // Counts arrive keyed by category id; the pills speak keys.
  const categoryCounts = useMemo(() => {
    if (!counts.data || !categories) return undefined;
    return Object.fromEntries(categories.map((row) => [row.key, counts.data[row.id] ?? 0]));
  }, [counts.data, categories]);

  const isFiltered = Boolean(search.query) || filters.isActive;
  const showEndingSoon = !isFiltered && filters.sort === DEFAULT_OFFER_SORT;
  const endingSoon = useEndingSoonOffers(ENDING_SOON_DAYS, ENDING_SOON_LIMIT, showEndingSoon);

  const saved = useSavedVendorToggle();
  const [sheetOpen, setSheetOpen] = useState(false);

  const offers = useMemo(() => grid.data?.pages.flatMap((page) => page.rows) ?? [], [grid.data]);

  return {
    search,
    filters,
    categoryOptions,
    regionOptions,
    categoryCounts,
    offers,
    total: grid.data?.pages[0]?.total ?? 0,
    endingSoon: {
      offers: showEndingSoon ? (endingSoon.data ?? []) : [],
      isLoading: showEndingSoon && endingSoon.isPending,
    },
    saved,
    sheet: { open: sheetOpen, show: () => setSheetOpen(true), hide: () => setSheetOpen(false) },
    error: grid.error,
    isLoading: grid.isPending,
    isRefreshing:
      search.isPending ||
      filters.query !== debounced ||
      (grid.isFetching && !grid.isFetchingNextPage && !grid.isPending),
    hasMore: grid.hasNextPage,
    isLoadingMore: grid.isFetchingNextPage,
    loadMore: grid.fetchNextPage,
    isFiltered,
  };
}

export type OffersState = ReturnType<typeof useOffers>;
