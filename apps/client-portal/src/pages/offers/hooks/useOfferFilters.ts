import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { FilterRefModel, OfferSortKey } from '@/lib/types';
import { DEFAULT_OFFER_SORT, OFFER_SORT_OPTIONS } from '../schema/offers';

const ALLOWED_SORTS = new Set<string>(OFFER_SORT_OPTIONS.map((option) => option.value));

/**
 * The offers directory's filters, mirrored in the URL so a filtered list
 * survives a refresh and a shared link ("photographers with a sale on").
 *
 * The URL carries category and location *keys*, as Discover and the public
 * site's `/offers?category=photography` do; they are resolved to the ids the
 * RPC takes here. A key the reference tables no longer publish degrades to
 * "no filter" — but only once they've loaded, so a first paint never drops a
 * legitimate filter.
 */
export function useOfferFilters(refs: { categories: FilterRefModel[]; regions: FilterRefModel[] }) {
  const [params, setParams] = useSearchParams();

  const resolve = (list: FilterRefModel[], raw: string | null) => {
    const key = raw?.trim() || '';
    if (!key) return { key: '', id: null as string | null };
    if (list.length === 0) return { key, id: null }; // not loaded yet: keep it
    const row = list.find((entry) => entry.key === key);
    return row ? { key, id: row.id } : { key: '', id: null };
  };

  const category = resolve(refs.categories, params.get('category'));
  const region = resolve(refs.regions, params.get('region'));

  const rawSort = params.get('sort')?.trim();
  const sort = (
    rawSort && ALLOWED_SORTS.has(rawSort) ? rawSort : DEFAULT_OFFER_SORT
  ) as OfferSortKey;

  const write = useCallback(
    (key: string, value: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value && !(key === 'sort' && value === DEFAULT_OFFER_SORT)) next.set(key, value);
          else next.delete(key);
          // Retired numbered paging: drop a stale ?page= from old links.
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        ['category', 'region', 'sort', 'page'].forEach((key) => next.delete(key));
        return next;
      },
      { replace: true },
    );
  }, [setParams]);

  const activeCount = (category.key ? 1 : 0) + (region.key ? 1 : 0);

  const query = useMemo(
    () => ({ categoryId: category.id, regionId: region.id, sort }),
    [category.id, region.id, sort],
  );

  return {
    categoryKey: category.key,
    regionKey: region.key,
    sort,
    setCategory: (key: string) => write('category', key),
    setRegion: (key: string) => write('region', key),
    setSort: (key: string) => write('sort', key),
    reset,
    /** Filters that narrow the list (sort only reorders). */
    activeCount,
    isActive: activeCount > 0,
    /** The id form the RPC takes. */
    query,
  };
}

export type OfferFilters = ReturnType<typeof useOfferFilters>;
