import type { OfferSortKey } from '@/lib/types';

/**
 * Orderings offered above the offers grid. Values must stay inside what
 * `search_public_offers` recognises — anything else falls back to
 * 'recommended' server-side.
 *
 * "Biggest saving" compares offers as an amount taken off their cheapest
 * covered tier, since "20% off" and "UGX 200,000 off" can't be ranked as they
 * are written.
 */
export const OFFER_SORT_OPTIONS: { value: OfferSortKey; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'ending', label: 'Ending soonest' },
  { value: 'saving', label: 'Biggest saving' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Top-rated vendors' },
];

export const DEFAULT_OFFER_SORT: OfferSortKey = 'recommended';

/** "Ending soon" means within this many days. */
export const ENDING_SOON_DAYS = 7;

/** How many offers the Ending soon rail holds. */
export const ENDING_SOON_LIMIT = 12;

/** How long a filter change waits before it reaches the server (coalesces bursts). */
export const OFFER_FILTER_DEBOUNCE_MS = 200;
