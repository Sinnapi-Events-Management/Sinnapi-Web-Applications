import { useCallback } from 'react';
import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { FEATURES } from '@sinnapi/utils/constants';
import {
  paginate,
  rpcErrorMessage,
  PACKAGE_PUBLIC_COLUMNS,
  todayIso,
  BOOKING_PAYMENT_WINDOW_COLUMNS,
  LIST_TIMING,
  bookingSearchArgs,
  quotationSearchArgs,
  toFacetCounts,
  type PageFilters,
  type PageParams,
  type PageQuery,
  type Paged,
  type PaymentTermsPreview,
} from '@sinnapi/ui';
import type { PackageOfferRow } from '@sinnapi/ui/offers';
import type { FxQuoteView } from '@sinnapi/ui/payments';
import type {
  ReviewDraft,
  ReviewQueueRow,
  VendorReview,
  VendorReviewState,
} from '@sinnapi/ui/reviews';
import { supabase } from '@/lib/supabase';
import { readFunctionError, EDGE_FUNCTION_TIMEOUT_MS } from '@/lib/functions';
import { fetchLatestDeletionRequest } from '@/lib/accountApi';
import { useAuth } from '@/auth/AuthProvider';
import type {
  OfferSortKey,
  ClientDashboardOverviewModel,
  PackageModel,
  VendorDetailModel,
  VendorMediaModel,
  VendorSearchCardModel,
  VendorSearchFilters,
  VendorSearchPage,
  VendorFacetCounts,
  FilterRefModel,
  VendorOptionModel,
  BookingListModel,
  BookingDetailModel,
  DirectoryProfile,
  BookingStatusEventModel,
  QuotationListModel,
  QuotationListRowModel,
  VendorQuotationModel,
  QuotationDetailModel,
  QuotationStatusEventModel,
  QuotationBookingModel,
  MyEventModel,
  MyEventDetailModel,
  MyEventBudgetModel,
  EventBudgetSummaryModel,
  EventRequirementModel,
  EventVendorModel,
  VendorRecommendationModel,
  QuoteComparisonModel,
  BudgetCheckModel,
  ServiceCategoryOption,
  EventTypeOption,
  EscrowModel,
  EscrowRefundModel,
  EscrowDetailModel,
  SettlementRequestModel,
  SettlementEventModel,
  EscrowQuoteModel,
  EscrowEventModel,
  EscrowPayoutModel,
  PaymentListModel,
  PaymentReturnModel,
  PaymentTallyModel,
  ConversationModel,
  EngagedVendorModel,
  MessageModel,
  NotificationModel,
  NotificationPage,
  ProfileModel,
  VendorOfferModel,
  PublicOfferModel,
  QuotationOfferModel,
} from '@/lib/types';

const VENDOR_CARD =
  'id,slug,business_name,base_city,primary_image_url,profile_image_url,starting_price,starting_price_currency,avg_rating,review_count,is_featured';

/**
 * Re-raises a cancelled request as a real `AbortError`.
 *
 * PostgREST catches an aborted fetch and hands it back as an ordinary
 * `{ error }` result rather than rejecting, so a superseded request would
 * otherwise surface as a genuine failure — a red error panel every time someone
 * changes a filter mid-flight. TanStack Query only treats a rejection as a
 * cancellation, so the abort has to be thrown, not returned.
 *
 * Call it after the await and before inspecting `error`.
 */
function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Request aborted', 'AbortError');
}

// Shared react-query options for a server-paginated list: the page params are
// part of the key (so each page/sort caches independently) and the previous
// page stays visible while the next one loads.
//
// The pagination contract itself (`PageParams`/`Paged`/`paginate`) is shared
// across all three portals from `@sinnapi/ui`. Only this thin react-query
// binding is portal-local, since the design system does not depend on
// react-query.
function pagedOptions<Row>(
  key: readonly unknown[],
  params: PageParams,
  /**
   * Receives react-query's abort signal. A fetcher that hands it to the
   * builder (`.abortSignal(signal)`) has its request cancelled the moment a
   * newer page / sort / filter replaces it, instead of finishing for nobody.
   * Fetchers that ignore it behave exactly as before.
   */
  fetcher: (signal: AbortSignal) => Promise<Paged<Row>>,
) {
  return {
    // The list's own key stays the prefix, so existing broad invalidations
    // (`invalidateQueries({ queryKey: ['bookings'] })`) still match every page.
    queryKey: [...key, params.page, params.pageSize, params.sort, params.filters] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => fetcher(signal),
    placeholderData: keepPreviousData,
  };
}

// ---------- Vendors ----------

/**
 * How many cards Discover pulls per "View more". Small on purpose: the grid is
 * image-heavy, and the marketplace is large enough that a first paint holding
 * the whole catalogue would cost seconds of transfer and decode for rows nobody
 * scrolls to. The RPC clamps anything above 48. Twelve divides evenly into the
 * grid's 1-, 2-, 3- and 4-column layouts, so a page never ends on a ragged row.
 */
export const VENDOR_PAGE_SIZE = 12;

/** The filter arguments shared by the grid query and the facet counts. */
function toVendorRpcArgs(filters: VendorSearchFilters) {
  return {
    p_q: filters.q ?? null,
    p_category: filters.category ?? null,
    p_region: filters.region ?? null,
    p_price_min: filters.priceMin ?? null,
    p_price_max: filters.priceMax ?? null,
    p_min_rating: filters.minRating ?? null,
    p_saved_only: filters.savedOnly ?? false,
  };
}

/** A `search_vendors_public` row: the card model plus the window count. */
type VendorSearchRow = VendorSearchCardModel & { total_count: number };

/**
 * Projects a result row onto the card model, dropping the window count that
 * rides along on every row. Spelled out rather than spread so the shape a card
 * receives is stated once, here at the data boundary, instead of being whatever
 * the RPC happens to return.
 */
function toVendorCard(row: VendorSearchRow): VendorSearchCardModel {
  return {
    id: row.id,
    slug: row.slug,
    business_name: row.business_name,
    base_city: row.base_city,
    biography: row.biography,
    primary_image_url: row.primary_image_url,
    profile_image_url: row.profile_image_url,
    cover_image_url: row.cover_image_url ?? null,
    starting_price: row.starting_price,
    starting_price_currency: row.starting_price_currency,
    avg_rating: Number(row.avg_rating ?? 0),
    review_count: row.review_count,
    is_featured: row.is_featured,
    categories: row.categories ?? [],
    partner_plan: row.partner_plan ?? null,
  };
}

/**
 * One page of the discovery grid.
 *
 * Search, category, region, price, rating, sort and paging all resolve inside
 * `search_vendors_public`, against the whole marketplace. The previous approach
 * — pull 36 rows, narrow them in the browser — could not be made correct here:
 * category and region live in join tables (`vendor_services`,
 * `vendor_service_regions`) that a card row never carries, so those filters
 * would silently do nothing, and price/rating would apply to whichever rows
 * happened to arrive first rather than to the catalogue.
 *
 * `total` rides on every row as a window count over the filtered set before
 * limit/offset, so "N of M" is the real total and there is no second count
 * query to fall out of sync with the page.
 */
async function searchVendors(
  filters: VendorSearchFilters,
  {
    offset,
    signal,
    limit = VENDOR_PAGE_SIZE,
  }: { offset: number; signal: AbortSignal; limit?: number },
): Promise<VendorSearchPage> {
  const { data, error } = await supabase
    .rpc('search_vendors_public', {
      ...toVendorRpcArgs(filters),
      p_sort: filters.sort ?? 'recommended',
      p_exclude_featured: filters.excludeFeatured ?? false,
      p_limit: limit,
      p_offset: offset,
    })
    .abortSignal(signal);
  throwIfAborted(signal);
  if (error) throw error;

  const rows = (data ?? []) as VendorSearchRow[];
  return {
    vendors: rows.map(toVendorCard),
    total: rows[0]?.total_count ?? 0,
    offset,
  };
}

/**
 * The paginated discovery grid, as an infinite query whose cursor is the row
 * offset. `total` comes back on every page, so "is there more" is a comparison
 * rather than a guess about whether a short page means the end.
 *
 * `keepPreviousData` is what makes filtering feel instant instead of flickery:
 * switching a facet keeps the current cards on screen (the page dims them via
 * `isRefreshing`) rather than unmounting the grid into skeletons and snapping
 * the page height around. The first load has no previous data, so it still gets
 * a proper loading state.
 *
 * `signal` is forwarded to PostgREST so a page superseded mid-flight — the
 * client changed a filter before it landed — is actually cancelled rather than
 * left to arrive and be discarded. Reading it off the context is also what arms
 * TanStack Query's cancellation: it only aborts a fetch whose queryFn consumed
 * the signal.
 */
export function useVendorSearch(filters: VendorSearchFilters) {
  return useInfiniteQuery({
    queryKey: ['vendors', 'search', filters],
    queryFn: ({ pageParam, signal }) => searchVendors(filters, { offset: pageParam, signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const loaded = lastPage.offset + lastPage.vendors.length;
      // An empty page ends the list even if `total` disagrees, so a count that
      // shifts between requests can't leave "View more" fetching forever.
      if (lastPage.vendors.length === 0 || loaded >= lastPage.total) return undefined;
      return loaded;
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * Result counts for every category and region option under the current
 * filters, so each dropdown can label itself ("Photographer (24)") and disable
 * the options that lead nowhere. Each facet ignores its own selection — see
 * `count_vendor_facets_public` — so the counts answer "what would I get if I
 * switched to this", not "what am I already looking at".
 *
 * The RPC arguments double as the cache key, which is what keeps `sort` out of
 * it: `toVendorRpcArgs` never sends a sort, and re-ordering the grid cannot
 * change a count — so a re-sort reuses these results instead of refetching them.
 */
export function useVendorFacetCounts(filters: VendorSearchFilters) {
  const args = toVendorRpcArgs(filters);
  return useQuery({
    queryKey: ['vendors', 'facets', args],
    queryFn: async ({ signal }): Promise<VendorFacetCounts> => {
      const { data, error } = await supabase
        .rpc('count_vendor_facets_public', args)
        .abortSignal(signal);
      throwIfAborted(signal);
      if (error) throw error;
      return (
        (data ?? []) as { facet: keyof VendorFacetCounts; key: string; count: number }[]
      ).reduce(
        (acc, row) => {
          if (acc[row.facet]) acc[row.facet][row.key] = Number(row.count);
          return acc;
        },
        { category: {}, region: {} } as VendorFacetCounts,
      );
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * Featured and partner vendors for the rail above Discover's grid — paid
 * partners first (highest plan), then admin-featured, as
 * `list_featured_vendors_public` orders them. Rarely changes, so it is held
 * for five minutes rather than refetched on every visit.
 */
export function useFeaturedVendors(limit = 12) {
  return useQuery({
    queryKey: ['vendors', 'featured', limit],
    queryFn: async ({ signal }): Promise<VendorSearchCardModel[]> => {
      const { data, error } = await supabase
        .rpc('list_featured_vendors_public', { p_limit: limit })
        .abortSignal(signal);
      throwIfAborted(signal);
      if (error) throw error;
      return ((data ?? []) as VendorSearchRow[]).map(toVendorCard);
    },
    staleTime: 5 * 60_000,
  });
}

const SAVED_IDS_KEY = ['vendors', 'saved', 'ids'] as const;

/**
 * The ids of every vendor the signed-in client has saved, as a Set, so each
 * card's heart is a membership test instead of a column every vendor RPC would
 * have to carry. RLS (`saved_vendors_read_own`) scopes the read to the caller.
 */
export function useSavedVendorIds() {
  return useQuery({
    queryKey: SAVED_IDS_KEY,
    queryFn: async ({ signal }): Promise<Set<string>> => {
      const { data, error } = await supabase
        .from('saved_vendors')
        .select('vendor_id')
        .abortSignal(signal);
      throwIfAborted(signal);
      if (error) throw error;
      return new Set((data ?? []).map((row: { vendor_id: string }) => row.vendor_id));
    },
    staleTime: 60_000,
  });
}

/**
 * Save or unsave a vendor. The heart flips at once (optimistic) and rolls
 * back if the server refuses. On settle, every view built from the saved set
 * re-reads: "Saved only" grids, their counts, and the dashboard panel.
 */
export function useToggleSavedVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ vendorId, save }: { vendorId: string; save: boolean }) => {
      const { error } = await supabase.rpc(save ? 'save_vendor' : 'unsave_vendor', {
        p_vendor_id: vendorId,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onMutate: async ({ vendorId, save }) => {
      await queryClient.cancelQueries({ queryKey: SAVED_IDS_KEY });
      const previous = queryClient.getQueryData<Set<string>>(SAVED_IDS_KEY);
      const next = new Set(previous ?? []);
      if (save) next.add(vendorId);
      else next.delete(vendorId);
      queryClient.setQueryData(SAVED_IDS_KEY, next);
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(SAVED_IDS_KEY, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: SAVED_IDS_KEY });
      void queryClient.invalidateQueries({
        predicate: (query) => {
          const [root, kind, args] = query.queryKey as [string, string, Record<string, unknown>?];
          if (root !== 'vendors') return false;
          if (kind === 'saved-preview') return true;
          // Only grids/counts already narrowed to the saved set can change.
          return (
            (kind === 'search' && args?.savedOnly === true) ||
            (kind === 'facets' && args?.p_saved_only === true)
          );
        },
      });
    },
  });
}

/**
 * A few saved vendors and how many there are in all, for the dashboard panel.
 * The same search RPC as Discover's "Saved only" view, so the two can never
 * disagree about what counts as saved (a vendor gone private drops from both).
 */
export function useSavedVendorsPreview(limit = 4) {
  return useQuery({
    queryKey: ['vendors', 'saved-preview', limit],
    queryFn: async ({ signal }) => {
      const page = await searchVendors(
        { savedOnly: true, sort: 'recommended' },
        { offset: 0, signal, limit },
      );
      return { vendors: page.vendors, total: page.total };
    },
  });
}

/**
 * Category and region options for the discovery filters, read from the same
 * reference tables the admin portal maintains rather than hard-coded here — a
 * category an admin adds or retires shows up without a client-portal release.
 * Both are world-readable (`ref_read_categories` / `ref_read_regions`) and
 * change rarely, so they are cached for the session.
 */
export function useFilterRefData() {
  return useQuery({
    queryKey: ['filter-ref-data'],
    staleTime: Infinity,
    queryFn: async () => {
      const [categories, regions] = await Promise.all([
        supabase
          .from('service_categories')
          .select('id,key,name')
          .eq('is_active', true)
          .order('name', { ascending: true }),
        supabase
          .from('service_regions')
          .select('id,key,name')
          .eq('is_active', true)
          .order('name', { ascending: true }),
      ]);
      if (categories.error) throw categories.error;
      if (regions.error) throw regions.error;
      return {
        categories: (categories.data ?? []) as FilterRefModel[],
        regions: (regions.data ?? []) as FilterRefModel[],
      };
    },
  });
}

export function useVendor(slug: string) {
  return useQuery({
    queryKey: ['vendor', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select(`${VENDOR_CARD},biography,website,pricing_model,lead_time,years_in_operation`)
        .eq('slug', slug)
        .eq('status', 'active')
        .eq('visibility', 'public')
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw error;
      return (data as VendorDetailModel) ?? null;
    },
  });
}

/**
 * A vendor's published packages, for the profile page and the quote request.
 *
 * No `visibility` filter here, and deliberately: the read policy already
 * decides what a client may see, and repeating the rule in the query is how the
 * two come to disagree. What the query does add is the ordering the vendor
 * arranged, and the `tier_id is null` scope on the add-on embed — without it
 * every tier line arrives twice and each tier's total is computed over the
 * whole package.
 */
export function useVendorPackages(vendorId?: string) {
  return useQuery({
    queryKey: ['vendor-packages', vendorId],
    enabled: !!vendorId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quote_templates')
        .select(PACKAGE_PUBLIC_COLUMNS)
        .eq('vendor_id', vendorId!)
        .is('deleted_at', null)
        .is('quote_template_items.tier_id', null)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as PackageModel[];
    },
  });
}

/**
 * Every live offer on every published package of one vendor, in one read.
 *
 * One RPC rather than one `package_offers` call per card. A profile shows up to
 * six packages and this page is navigated back to constantly (a client compares
 * two vendors by flipping between them), so six round trips per visit is six
 * too many.
 *
 * The rows are grouped and matched to a tier by `groupOffersByPackage` and
 * `offersForTier` from the shared kit — not re-derived here, because the same
 * grouping backs the marketing site's server-rendered profile and the two must
 * not disagree about which tier an offer covers.
 *
 * A failure costs the profile its offer badges and nothing else, so nothing on
 * that page gates on this.
 */
export function useVendorPackageOffers(vendorId?: string) {
  return useQuery({
    queryKey: ['vendor-package-offers', vendorId],
    enabled: !!vendorId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('vendor_package_offers', {
        p_vendor_id: vendorId!,
      });
      if (error) throw error;
      return (data ?? []) as PackageOfferRow[];
    },
  });
}

/**
 * What this vendor is running, for the strip at the top of their profile.
 *
 * Distinct from `useVendorPackageOffers`, which is per package: this is one row
 * per offer with the packages it covers named on it, which is what a summary
 * strip needs and what a per-package read cannot give without the caller
 * de-duplicating.
 */
export function useVendorOffers(vendorId?: string) {
  return useQuery({
    queryKey: ['vendor-offers', vendorId],
    enabled: !!vendorId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('vendor_offers', { p_vendor_id: vendorId! });
      if (error) throw error;
      return (data ?? []) as VendorOfferModel[];
    },
  });
}

/** The filters the offers directory, its counts and its rails share. */
export type OfferSearchFilters = {
  search?: string;
  categoryId?: string | null;
  regionId?: string | null;
  sort?: OfferSortKey;
  endsWithinDays?: number | null;
};

/** Page size for the offers grid — divides evenly into 1–4 columns. */
export const OFFER_PAGE_SIZE = 12;

async function searchOffers(
  filters: OfferSearchFilters,
  { offset, limit, signal }: { offset: number; limit: number; signal: AbortSignal },
) {
  const { data, error } = await supabase
    .rpc('search_public_offers', {
      p_search: filters.search?.trim() || null,
      p_category_id: filters.categoryId ?? null,
      p_region_id: filters.regionId ?? null,
      p_limit: limit,
      p_offset: offset,
      p_sort: filters.sort ?? 'recommended',
      p_ends_within_days: filters.endsWithinDays ?? null,
    })
    .abortSignal(signal);
  throwIfAborted(signal);
  if (error) throw error;
  const rows = (data ?? []) as PublicOfferModel[];
  return { rows, total: Number(rows[0]?.total_count ?? 0), offset };
}

/**
 * The offers grid, as an infinite query (Load more) — the same paging Discover
 * uses (user's choice, 2026-12-20, replacing numbered pages). Keeps the
 * previous results on screen while a filter change loads, so the grid dims
 * instead of collapsing.
 */
export function useOfferSearch(filters: OfferSearchFilters) {
  return useInfiniteQuery({
    queryKey: ['offers', 'search', filters],
    queryFn: ({ pageParam, signal }) =>
      searchOffers(filters, { offset: pageParam, limit: OFFER_PAGE_SIZE, signal }),
    initialPageParam: 0,
    getNextPageParam: (last) => {
      const loaded = last.offset + last.rows.length;
      if (last.rows.length === 0 || loaded >= last.total) return undefined;
      return loaded;
    },
    placeholderData: keepPreviousData,
  });
}

/** Offers ending within `days`, soonest first — the "Ending soon" rail. */
export function useEndingSoonOffers(days: number, limit: number, enabled: boolean) {
  return useQuery({
    queryKey: ['offers', 'ending-soon', days, limit],
    enabled,
    queryFn: async ({ signal }) =>
      (await searchOffers({ sort: 'ending', endsWithinDays: days }, { offset: 0, limit, signal }))
        .rows,
    staleTime: 60_000,
  });
}

/**
 * Live offers per category under the other filters (category released), for
 * the pills. Keyed by category id; absent means zero.
 */
export function useOfferCategoryCounts(filters: Pick<OfferSearchFilters, 'search' | 'regionId'>) {
  const args = {
    p_search: filters.search?.trim() || null,
    p_region_id: filters.regionId ?? null,
  };
  return useQuery({
    queryKey: ['offers', 'category-counts', args],
    queryFn: async ({ signal }): Promise<Record<string, number>> => {
      const { data, error } = await supabase
        .rpc('count_public_offers_by_category', args)
        .abortSignal(signal);
      throwIfAborted(signal);
      if (error) throw error;
      return Object.fromEntries(
        ((data ?? []) as { category_id: string; count: number }[]).map((row) => [
          row.category_id,
          Number(row.count),
        ]),
      );
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * The offer a quotation was priced with, by name.
 *
 * A quotation carries `offer_discount_id` and `offer_discount_total`, but
 * `discounts_read` only admits a LIVE discount — and by the time a client opens
 * an old quote the campaign behind it has usually ended. Without this the
 * saving on a past quote renders as an amount with no name, which is the one
 * thing a client will ask support about.
 */
export function useQuotationOffer(quotationId?: string) {
  return useQuery({
    queryKey: ['quotation-offer', quotationId],
    enabled: !!quotationId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('quotation_offer', {
        p_quotation_id: quotationId!,
      });
      if (error) throw error;
      return ((data ?? []) as QuotationOfferModel[])[0] ?? null;
    },
  });
}

/**
 * A public vendor's portfolio — the gallery on the vendor detail page.
 *
 * Ordered the way the vendor curated it: the primary shot first, then their own
 * `sort_order`, with `created_at` breaking ties so the sequence is stable across
 * refetches (the lightbox indexes into this array, so an unstable order would
 * move the image out from under an open viewer).
 *
 * `vmedia_read` exposes these rows to anon and authenticated alike for public
 * vendors, so no session is required.
 */
/**
 * The days a vendor cannot take work, from today forward.
 *
 * Readable without being the vendor: `blocked_read` discloses blocked dates for
 * any published vendor, which is the whole point — a client deciding on a date
 * should not have to send a request to find out it was never available.
 *
 * Only the date is selected. The row also carries a `reason` and a `source`,
 * and both are the vendor's business: "unavailable" is all a client needs, and
 * "blocked — hospital appointment" is not something to publish on their
 * profile. Past days are dropped server-side; nobody can book them anyway.
 */
export function useVendorUnavailableDates(vendorId: string | undefined) {
  return useQuery({
    queryKey: ['vendor-unavailable', vendorId],
    enabled: Boolean(vendorId),
    // Availability changes when the vendor blocks a day, not when a client
    // reopens a profile — a minute of staleness saves the round trip on every
    // tab back to the page.
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_blocked_dates')
        .select('blocked_date')
        .eq('vendor_id', vendorId!)
        .gte('blocked_date', todayIso())
        .order('blocked_date', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => row.blocked_date as string);
    },
  });
}

export function useVendorMedia(vendorId: string | undefined) {
  return useQuery({
    queryKey: ['vendor-media', vendorId],
    enabled: Boolean(vendorId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_media')
        .select('id,media_type,url,caption,is_primary,sort_order')
        .eq('vendor_id', vendorId)
        .is('deleted_at', null)
        .order('is_primary', { ascending: false })
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as VendorMediaModel[];
    },
  });
}

// ---------- Bookings ----------
/**
 * The list's columns as `search_bookings` returns them. `vendors` is a plain
 * jsonb column there (same `{ business_name, slug, primary_image_url }` shape
 * as the embed), so it is selected by name rather than as a relation.
 */
const BOOKING_SEARCH_SELECT =
  'id,reference_no,status,event_date,amount,currency,payment_type,payment_terms_status,vendor_id,' +
  `${BOOKING_PAYMENT_WINDOW_COLUMNS},vendors`;

/**
 * One page of the client's bookings, searched and filtered, ordered by event
 * date unless re-sorted. `search_bookings` (p_vendor_id null) scopes to the
 * caller's own bookings and hides soft-deleted rows; ordering, range and count
 * stay PostgREST's, through the shared `paginate`.
 *
 * `throwOnError` because `paginate` reads only `data`/`count`: without it a
 * failed call renders as "No bookings yet".
 */
export function useBookings(params: PageParams) {
  return useQuery(
    pagedOptions(['bookings'], params, (signal) =>
      paginate<BookingListModel>(
        supabase
          .rpc('search_bookings', bookingSearchArgs(null, params.filters), { count: 'exact' })
          .select(BOOKING_SEARCH_SELECT)
          .abortSignal(signal)
          .throwOnError() as unknown as PageQuery,
        params,
        { field: 'event_date', ascending: false },
      ),
    ),
  );
}

/**
 * Per-option counts for the bookings filter dropdowns. Same key prefix as the
 * list, so every `['bookings']` invalidation refreshes these too.
 */
export function useBookingFacets(filters: PageFilters) {
  return useQuery({
    queryKey: ['bookings', 'facets', filters] as const,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .rpc('booking_list_facets', bookingSearchArgs(null, filters))
        .abortSignal(signal);
      if (error) throw error;
      return toFacetCounts(data);
    },
    // Counts are the heaviest, least urgent call: reuse a set for a minute.
    staleTime: LIST_TIMING.countsStaleMs,
    placeholderData: keepPreviousData,
  });
}

/**
 * One booking with everything behind it: the vendor, the quotation it was made
 * from with that quote's priced lines, and the event it hangs off.
 *
 * Embedded rather than fetched separately because all three answer questions
 * asked *about this booking* — "is this the price I agreed?", "which event was
 * this for?", "why can I not change the terms?" — and a second round trip per
 * card turns one page into four loading states.
 *
 * No RPC is involved: `quotations_read` matches on `client_id` and `q_items_rw`
 * follows it to the lines, so the client already had the grant. Both embeds
 * resolve to null on a booking placed straight against a service, which is the
 * common case and not an error.
 */
const BOOKING_DETAIL_SELECT = [
  '*',
  'vendors(business_name,slug,primary_image_url,owner_id)',
  // `offer_discount_total` rides along so the booking's copy of the quote adds
  // up: without it `quotationPricing` would fall back to a derived total that
  // ignores the promotion and overstate what the client owes.
  'quotations(id,reference_no,status,currency,subtotal,discount_total,offer_discount_total,tax_total,total,' +
    'valid_until,request_details,version_no,advance_rate,advance_release_days_before,' +
    'advance_terms_note,sent_at,responded_at,created_at,' +
    'quotation_items(id,description,quantity,unit_price,line_total,sort_order))',
  'events(id,title,event_date,location,payment_type,payment_terms_note)',
].join(',');

export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select(BOOKING_DETAIL_SELECT)
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as BookingDetailModel) ?? null;
    },
    enabled: !!id,
  });
}

/**
 * A booking's status trail, oldest first — the order it reads in as a timeline.
 * The table is append-only and trigger-written, so this needs no invalidation
 * of its own: it is refetched alongside the booking whenever a status changes.
 */
export function useBookingStatusHistory(id: string) {
  return useQuery({
    queryKey: ['booking-history', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('booking_status_history')
        .select('id,from_status,to_status,reason,occurred_at')
        .eq('booking_id', id)
        .order('occurred_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as BookingStatusEventModel[];
    },
    enabled: !!id,
  });
}

// ---------- Quotations ----------
const QUOTATION_LIST_SELECT =
  'id,reference_no,status,total,currency,valid_until,created_at,vendor_id,vendors(business_name,slug)';

/**
 * Quotes that are worth putting side by side: a draft or an expired quote is
 * not a live offer, so the comparison view never sees them.
 */
const COMPARABLE_QUOTE_STATUSES = ['sent', 'accepted', 'revised'];

/** `search_quotations`' columns for the list; `vendors` is a jsonb column there. */
const QUOTATION_SEARCH_SELECT =
  'id,reference_no,status,total,currency,valid_until,created_at,vendor_id,vendors,event_on';

/**
 * One page of the client's quotations, searched and filtered, newest first
 * unless re-sorted. `event_on` is the quote's event date (its own, else the
 * linked event's). See useBookings for the scoping and `throwOnError`.
 */
export function useQuotations(params: PageParams) {
  return useQuery(
    pagedOptions(['quotations'], params, (signal) =>
      paginate<QuotationListRowModel>(
        supabase
          .rpc('search_quotations', quotationSearchArgs(null, params.filters), { count: 'exact' })
          .select(QUOTATION_SEARCH_SELECT)
          .abortSignal(signal)
          .throwOnError() as unknown as PageQuery,
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

/** Status counts for the quotations filter, under the list's other filters. */
export function useQuotationFacets(filters: PageFilters) {
  return useQuery({
    queryKey: ['quotations', 'facets', filters] as const,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .rpc('quotation_list_facets', quotationSearchArgs(null, filters))
        .abortSignal(signal);
      if (error) throw error;
      return toFacetCounts(data);
    },
    // Counts are the heaviest, least urgent call: reuse a set for a minute.
    staleTime: LIST_TIMING.countsStaleMs,
    placeholderData: keepPreviousData,
  });
}

const VENDOR_QUOTATION_SELECT =
  'id,reference_no,status,total,currency,valid_until,created_at,vendor_id,events(title,event_date)';

/**
 * The client's quotes with one vendor, newest first, for the vendor profile's
 * "your quotes" strip. Every status is returned, including requested, draft,
 * declined and expired, so the strip is the complete history with this vendor.
 * Not paginated: a client rarely holds more than a handful
 * of quotes with any one vendor, and the strip has to show all of them to be
 * the place they are checked.
 *
 * Keyed under `['quotations']` so the accept, decline and void mutations, which
 * already invalidate that prefix, refresh the strip too. Without that, a quote
 * the client has just answered would still read "Review quote" on the profile.
 */
export function useQuotationsWithVendor(vendorId: string | undefined) {
  return useQuery({
    queryKey: ['quotations', 'vendor', vendorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotations')
        .select(VENDOR_QUOTATION_SELECT)
        .eq('vendor_id', vendorId!)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as VendorQuotationModel[];
    },
    enabled: !!vendorId,
  });
}

/**
 * One page of comparable quotes. The status narrowing happens server-side, so
 * the row count driving pagination counts only the quotes actually shown —
 * filtering the current page in the browser would have made "N rows" a lie.
 */
export function useComparableQuotations(params: PageParams) {
  return useQuery(
    pagedOptions(['quotations', 'comparable'], params, () =>
      paginate<QuotationListModel>(
        supabase
          .from('quotations')
          .select(QUOTATION_LIST_SELECT, { count: 'exact' })
          .in('status', COMPARABLE_QUOTE_STATUSES),
        params,
        { field: 'total', ascending: true },
      ),
    ),
  );
}

/**
 * One quotation, fully resolved: the vendor behind it, its priced lines and the
 * event it was requested for.
 *
 * Line items come back with the row rather than as a second read because a
 * quote without its breakdown is not a quote — there is no state of the detail
 * page that shows the total alone, so splitting them would only add a spinner.
 */
export function useQuotation(id: string) {
  return useQuery({
    queryKey: ['quotation', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotations')
        .select(
          '*,vendors(business_name,slug,primary_image_url,owner_id),quotation_items(id,description,quantity,unit_price,line_total,sort_order),events(id,title,event_date,payment_type,payment_terms_note),event_types(id,name)',
        )
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return (data as QuotationDetailModel) ?? null;
    },
    enabled: !!id,
  });
}

/**
 * The vendor's contact details for the client, resolved through
 * `get_profile_directory`. The directory releases the phone number only once the
 * client has engaged: a quote they accepted, or a booking past `requested` that
 * was not declined. Until then the name is still returned and `contact_visible`
 * is false, so the page can say when the details will appear.
 *
 * Keyed on the owner account rather than the vendor id because the directory
 * resolves profiles. Disabled until a vendor's owner is known, which is also the
 * case for a vendor whose account was removed.
 */
export function useVendorContact(ownerId: string | null | undefined) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['vendor-contact', ownerId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_profile_directory', { p_ids: [ownerId] });
      if (error) throw error;
      return ((data ?? []) as DirectoryProfile[])[0] ?? null;
    },
    enabled: !!ownerId,
  });

  return { contact: data ?? null, isLoading, error };
}

/**
 * The columns the quotation pages need about the booking made from a quote.
 *
 * The keyed variant repeats the list rather than concatenating onto the first:
 * supabase-js parses the select string as a *literal type* to infer the row
 * shape, and a runtime concatenation widens it to `string` — at which point the
 * inferred row becomes `GenericStringError` and the cast below stops compiling.
 */
// `payment_type` / `payment_settled_at` feed the quote page's Paid step.
const QUOTATION_BOOKING_SELECT =
  'id,reference_no,status,event_date,start_time,end_time,location,payment_type,payment_settled_at';
const QUOTATION_BOOKING_KEYED_SELECT =
  'id,reference_no,status,event_date,start_time,end_time,location,quotation_id';

/**
 * The booking made from this quotation, or null while it is still unscheduled.
 *
 * Read off `bookings` rather than embedded on the quotation because the
 * relation runs the other way — `bookings.quotation_id` is the foreign key — and
 * because this is the one fact on the page that changes without the quotation
 * row changing. Keying it separately lets the "create booking" write invalidate
 * just this.
 *
 * `maybeSingle` rather than a list: `ux_bookings_quotation` guarantees at most
 * one live booking per quote, so anything else is a schema violation and should
 * surface as an error rather than be silently sliced to `[0]`.
 */
export function useQuotationBooking(quotationId: string | undefined) {
  return useQuery({
    queryKey: ['quotation-booking', quotationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select(QUOTATION_BOOKING_SELECT)
        .eq('quotation_id', quotationId!)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw error;
      return (data as QuotationBookingModel) ?? null;
    },
    enabled: !!quotationId,
  });
}

/** Stable empty map, so consumers do not re-render on every fetch. */
const EMPTY_QUOTATION_BOOKINGS: Record<string, QuotationBookingModel> = {};

/**
 * The bookings made from a page of quotations, keyed by quotation.
 *
 * One query for the whole page rather than one per row — the same shape as
 * `useProfileDirectory` in the vendor portal, and for the same reason: a list
 * column that needs a fact the row does not carry must not become N requests.
 *
 * The key is the sorted id list, so react-query treats a re-render with the
 * same page as the same cache entry without the caller holding a stable array.
 */
export function useQuotationBookings(quotationIds: Array<string | null | undefined>) {
  const unique = Array.from(new Set(quotationIds.filter((v): v is string => !!v))).sort();

  const query = useQuery({
    queryKey: ['quotation-bookings', unique] as const,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select(QUOTATION_BOOKING_KEYED_SELECT)
        .in('quotation_id', unique)
        .is('deleted_at', null);
      if (error) throw error;
      const rows = (data ?? []) as Array<QuotationBookingModel & { quotation_id: string }>;
      return Object.fromEntries(rows.map((r) => [r.quotation_id, r])) as Record<
        string,
        QuotationBookingModel
      >;
    },
    enabled: unique.length > 0,
  });

  return {
    bookings: query.data ?? EMPTY_QUOTATION_BOOKINGS,
    isLoading: query.isLoading,
  };
}

/**
 * A quotation's status trail, oldest first — the order it reads in as a
 * timeline. The table is append-only and trigger-written, so this needs no
 * invalidation of its own: it is refetched alongside the quotation whenever a
 * status changes.
 */
export function useQuotationStatusHistory(id: string) {
  return useQuery({
    queryKey: ['quotation-history', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_status_history')
        .select('id,from_status,to_status,reason,occurred_at,actor_id')
        .eq('quotation_id', id)
        .order('occurred_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as QuotationStatusEventModel[];
    },
    enabled: !!id,
  });
}

// ---------- Events ----------
/**
 * The columns every event surface reads. The list carries `description` too:
 * the edit drawer opens from a card and needs the whole brief to seed its form.
 */
const MY_EVENT_COLUMNS =
  'id,title,description,event_date,location,status,source,budget_min,budget_max,currency,payment_type,payment_terms_note,cover_image_url,created_at,event_type_id,event_type:event_types(key,name)';

/**
 * The events the signed-in client posted.
 *
 * Scoped to `posted_by` explicitly. RLS alone is not enough here:
 * `events_public_read` lets ANY signed-in user read every published public
 * event, so the old `source = 'client'` filter listed other clients' events
 * as "My Events". Soft-deleted rows are excluded for the same reason — the
 * owner clause of that policy still lets the poster read them.
 *
 * The key carries the user id so a sign-out/sign-in on one tab cannot serve
 * the previous account's list from cache; `['my-events']` invalidations still
 * match it by prefix.
 */
export function useMyEvents() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: ['my-events', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select(MY_EVENT_COLUMNS)
        .eq('posted_by', uid as string)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as MyEventModel[];
    },
  });
}

/**
 * One posted event, for its detail page.
 *
 * Reads the same columns as the list rather than a wider set, because the event
 * page's extra content does not live on `events` — the budget rollup is an RPC
 * and the requirements are their own table. Sharing the projection means the
 * grid's cache warms the page it opens.
 */
export function useMyEvent(id: string) {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: ['my-event', id, uid],
    enabled: !!id && !!uid,
    queryFn: async () => {
      // Owner-scoped like the list: without it, any published event's id
      // opened the planning page for an event the reader does not own.
      const { data, error } = await supabase
        .from('events')
        .select(MY_EVENT_COLUMNS)
        .eq('id', id)
        .eq('posted_by', uid as string)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as MyEventDetailModel | null;
    },
  });
}

/**
 * The budget rollup for every event the client posted, keyed by event id.
 *
 * One request for the whole grid rather than one per card — see
 * `list_my_event_budgets` (0901g) for why that mattered enough to be its own
 * RPC. Returned as a Map because every consumer looks a row up by event id and
 * none of them iterates it.
 *
 * Invalidated by anything that moves money on an event, which is why the key is
 * flat: `['my-event-budgets']` is cheap to invalidate wholesale, and a client
 * has a handful of events, not a page of them.
 */
export function useMyEventBudgets() {
  return useQuery({
    queryKey: ['my-event-budgets'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_my_event_budgets');
      if (error) throw error;
      const rows = (data ?? []) as MyEventBudgetModel[];
      return new Map(rows.map((row) => [row.event_id, row]));
    },
  });
}

/**
 * The budget rollup for one event.
 *
 * Deliberately a separate read from `useMyEventBudgets` rather than a lookup
 * into it: the event page is reachable by deep link with no grid behind it, and
 * it shows two figures the grid does not (`unallocated_amount` and the band
 * counts). Both call through to the same `event_money_lines`, so the card and
 * the page cannot disagree about what is committed.
 */
export function useEventBudget(id: string) {
  return useQuery({
    queryKey: ['event-budget', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('event_budget_summary', { p_event_id: id });
      if (error) throw error;
      // `returns table` arrives as an array of one.
      const row = (data ?? [])[0] as EventBudgetSummaryModel | undefined;
      return row ?? null;
    },
  });
}

/**
 * The budget lines on one event, in the order the client arranged them.
 *
 * Cancelled lines are returned rather than filtered out. A line the client has
 * called off is still part of the plan's history — it keeps whatever quotes and
 * bookings were made against it — and hiding it would leave a client wondering
 * where the caterer they had been talking to went. The list decides how to show
 * them; the read does not decide for it.
 */
export function useEventRequirements(eventId: string) {
  return useQuery({
    queryKey: ['event-requirements', eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('event_requirement_summary', {
        p_event_id: eventId,
      });
      if (error) throw error;
      return (data ?? []) as EventRequirementModel[];
    },
  });
}

/**
 * Every vendor engagement on one event.
 *
 * Not paginated. A client's event has a handful of vendors in the running, not
 * a catalogue — and the board groups, filters and counts across the whole set,
 * all of which a page boundary would break. If an event ever attracts hundreds
 * of vendors this becomes a paged read and the grouping moves to the server;
 * until then, paging would be machinery serving nobody.
 */
export function useEventVendors(eventId: string, requirementId?: string | null) {
  return useQuery({
    queryKey: ['event-vendors', eventId, requirementId ?? null],
    enabled: !!eventId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_event_vendors', {
        p_event_id: eventId,
        p_requirement_id: requirementId ?? null,
      });
      if (error) throw error;
      return (data ?? []) as EventVendorModel[];
    },
  });
}

/**
 * "Would committing this take me over?", asked on demand.
 *
 * A callback rather than a `useQuery`, because the question is asked at the
 * moment of a click and its answer must be current. Caching it would mean a
 * client who left the dialog open while a vendor's quote landed would accept
 * against figures that had moved — and the RPC would then refuse them with a
 * number the dialog never showed.
 *
 * The dialog it feeds is advisory: the same check runs again inside
 * `respond_quotation`, which is what actually refuses. This exists so the
 * client sees the figure BEFORE they commit rather than as an error afterwards.
 */
export function useBudgetCheck(eventId: string) {
  return useCallback(
    async (args: {
      amount: number;
      currency: string;
      requirementId?: string | null;
      excludeQuotationId?: string | null;
      excludeBookingId?: string | null;
    }): Promise<BudgetCheckModel | null> => {
      const { data, error } = await supabase.rpc('event_budget_check', {
        p_event_id: eventId,
        p_amount: args.amount,
        p_currency: args.currency,
        p_requirement_id: args.requirementId ?? null,
        p_exclude_quotation_id: args.excludeQuotationId ?? null,
        p_exclude_booking_id: args.excludeBookingId ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
      return ((data ?? [])[0] as BudgetCheckModel | undefined) ?? null;
    },
    [eventId],
  );
}

/**
 * The writes on the vendor board.
 *
 * All three move something the budget cards are drawn from, so they invalidate
 * the same set: accepting a quote turns it into pending money, declining a
 * vendor closes their open quotes, and an invitation creates one. The event
 * page and the grid behind it both read those totals.
 */
export function useEventVendorMutations(eventId: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['event-vendors', eventId] });
    queryClient.invalidateQueries({ queryKey: ['event-requirements', eventId] });
    queryClient.invalidateQueries({ queryKey: ['event-budget', eventId] });
    queryClient.invalidateQueries({ queryKey: ['my-event-budgets'] });
    queryClient.invalidateQueries({ queryKey: ['quotations'] });
  };

  const setInterest = useMutation({
    mutationFn: async (input: { vendorId: string; status: string; reason?: string | null }) => {
      const { error } = await supabase.rpc('set_event_interest_status', {
        p_event_id: eventId,
        p_vendor_id: input.vendorId,
        p_status: input.status,
        p_reason: input.reason ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  const invite = useMutation({
    mutationFn: async (input: {
      vendorId: string;
      requirementId?: string | null;
      details?: string | null;
    }) => {
      const { data, error } = await supabase.rpc('invite_vendor_to_event', {
        p_event_id: eventId,
        p_vendor_id: input.vendorId,
        p_requirement_id: input.requirementId ?? null,
        p_details: input.details ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
      return data as string;
    },
    onSuccess: invalidate,
  });

  /**
   * Accepting a price.
   *
   * `acknowledgeOverBudget` is passed through rather than defaulted true, and
   * that is the whole point of the guard: the first call goes without it, is
   * refused with `budget_exceeded`, and only a client who has seen the figure
   * sends the second. Defaulting it here would silently disarm the feature.
   */
  const acceptQuote = useMutation({
    mutationFn: async (input: { quotationId: string; acknowledgeOverBudget?: boolean }) => {
      const { error } = await supabase.rpc('respond_quotation', {
        p_quotation_id: input.quotationId,
        p_action: 'accept',
        p_reason: null,
        p_acknowledge_over_budget: input.acknowledgeOverBudget ?? false,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  return { setInterest, invite, acceptQuote };
}

/**
 * Two to three quotations, side by side.
 *
 * `enabled` on there being at least two ids: one quote is not a comparison, and
 * firing the RPC for it would put a loading state behind a dialog that has
 * nothing to show yet.
 *
 * The ids are in the query key, so re-opening a comparison the client has
 * already made is instant — and changing the selection is a different cached
 * result rather than a refetch that blanks the columns already on screen.
 */
export function useQuoteComparison(eventId: string, quotationIds: string[]) {
  return useQuery({
    queryKey: ['event-quote-comparison', eventId, [...quotationIds].sort()],
    enabled: !!eventId && quotationIds.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('compare_event_quotations', {
        p_event_id: eventId,
        p_quotation_ids: quotationIds,
      });
      if (error) throw new Error(rpcErrorMessage(error));
      return (data ?? []) as QuoteComparisonModel[];
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * Vendors who could fill one budget line.
 *
 * The filters go to the server rather than being applied to a fetched list,
 * because each of them changes WHICH vendors are candidates, not just which of
 * a fetched page are shown — filtering client-side would hand back three of
 * twelve and call it a page. They are part of the query key so switching a
 * toggle is a distinct cached result rather than a refetch of the same one.
 *
 * `enabled` on the requirement: recommendations are only meaningful against a
 * line, because the line is what supplies the category to match on and the
 * headroom to price against. Unscoped, this would rank the whole marketplace.
 */
export function useVendorRecommendations(
  eventId: string,
  requirementId: string | null,
  filters: { onlyAvailable: boolean; withinBudget: boolean; matchRegion: boolean },
) {
  return useQuery({
    queryKey: ['event-recommendations', eventId, requirementId, filters],
    enabled: !!eventId && !!requirementId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('recommend_vendors_for_event', {
        p_event_id: eventId,
        p_requirement_id: requirementId,
        p_only_available: filters.onlyAvailable,
        p_within_budget: filters.withinBudget,
        p_match_region: filters.matchRegion,
      });
      if (error) throw error;
      return (data ?? []) as VendorRecommendationModel[];
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * The categories a budget line can be filed under.
 *
 * Its own read rather than a widening of `useFilterRefData`, because a line
 * needs the category's `id` and a discovery facet needs its `key` — see
 * `list_service_category_options` (0901h). Reference data an admin changes
 * about as often as they add a category, so it is cached for the session, the
 * same bargain `useEventTypeOptions` makes.
 */
export function useServiceCategoryOptions() {
  return useQuery({
    queryKey: ['service-category-options'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_service_category_options');
      if (error) throw error;
      return (data ?? []) as ServiceCategoryOption[];
    },
  });
}

/**
 * The three writes on a budget line, behind one hook.
 *
 * Together rather than as three hooks because they invalidate the same things
 * and always appear together on the same screen. Every one of them can move
 * money-adjacent figures, so all three refresh the requirement list AND both
 * budget reads: cancelling a line releases its allocation, which changes the
 * event's `unallocated_amount`, which is drawn two cards away and on the grid
 * behind this page.
 */
export function useRequirementMutations(eventId: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['event-requirements', eventId] });
    queryClient.invalidateQueries({ queryKey: ['event-budget', eventId] });
    queryClient.invalidateQueries({ queryKey: ['my-event-budgets'] });
  };

  const save = useMutation({
    mutationFn: async (input: {
      requirementId?: string | null;
      categoryId: string;
      title: string | null;
      brief: string | null;
      allocatedAmount: number | null;
      priority: string;
    }) => {
      const { data, error } = await supabase.rpc('save_event_requirement', {
        p_event_id: eventId,
        p_category_id: input.categoryId,
        p_title: input.title,
        p_brief: input.brief,
        p_allocated_amount: input.allocatedAmount,
        p_priority: input.priority,
        p_requirement_id: input.requirementId ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
      return data as string;
    },
    onSuccess: invalidate,
  });

  const cancel = useMutation({
    mutationFn: async (input: { requirementId: string; cancelled: boolean }) => {
      const { error } = await supabase.rpc('cancel_event_requirement', {
        p_requirement_id: input.requirementId,
        p_cancelled: input.cancelled,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (requirementId: string) => {
      const { error } = await supabase.rpc('delete_event_requirement', {
        p_requirement_id: requirementId,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  return { save, cancel, remove };
}

/**
 * The occasions a client can file an event under, in the order an admin put
 * them in.
 *
 * Only active types: this list is a picker for *new* events, so a retired
 * occasion has no business appearing in it. Reference data that changes about
 * as often as the admin edits it, so it's cached for the session rather than
 * refetched per drawer open — `staleTime: Infinity` with the query invalidated
 * only by a fresh page load, which is the same bargain the vendor filter
 * reference data makes.
 */
export function useEventTypeOptions() {
  return useQuery({
    queryKey: ['event-type-options'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_types')
        .select('id,name')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as EventTypeOption[];
    },
  });
}

// ---------- Escrow / Payments ----------
const ESCROW_LIST_SELECT =
  'id,status,created_at,gross_amount,net_payout_amount,agreed_amount,commission_amount,' +
  'psp_fee_amount,advance_amount,balance_amount,advance_release_due_at,advance_released_at,' +
  'balance_released_at,auto_release_due_at,timers_frozen_at,client_confirmed_at,failure_reason,' +
  'currency,booking_id,vendor_id,bookings(reference_no,status,event_date),vendors(business_name)';

/**
 * Every escrow the signed-in client funded, newest first.
 *
 * Scoped to `client_id` on purpose: `escrow_read` also admits vendor owners,
 * so without the filter a client who owns a vendor saw their customers'
 * escrows here (with a dispute button on each). One escrow per booking keeps
 * the whole list small, so the page filters, sorts and pages it in memory.
 */
export function useEscrow() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: ['escrow', uid],
    enabled: !!uid,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select(ESCROW_LIST_SELECT)
        .eq('client_id', uid!)
        .order('created_at', { ascending: false })
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []) as unknown as EscrowModel[];
    },
  });
}

/**
 * The client's refunds that actually went out (`completed` only: a
 * `settlement_recorded` refund still awaits a second admin's sign-off), for
 * the Escrow page's "Refunded to you" figure. A partial refund's amount lives only here, not on
 * the escrow row. Under the `['escrow', …]` key so the page's realtime
 * refresh covers it.
 */
export function useEscrowRefunds() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: ['escrow', uid, 'refunds'],
    enabled: !!uid,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('refunds')
        .select('amount,currency,status')
        .eq('client_id', uid!)
        .eq('status', 'completed')
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []) as EscrowRefundModel[];
    },
  });
}

/**
 * One page of the client's payment history. Previously capped at 50 rows with
 * no way to reach the rest; pagination replaces the cap.
 */
const PAYMENT_LIST_SELECT =
  'id,purpose,amount,currency,status,provider,provider_method,provider_ref,paid_at,created_at,' +
  'booking_id,failure_reason,bookings(reference_no,vendors(business_name))';

/**
 * Filters the Payments page sends, both optional:
 *   - `statuses`: comma-separated `payment_status` values (a tab can cover
 *     two, e.g. pending + processing);
 *   - `q`: a search over the provider reference, the booking code and the
 *     vendor's name.
 */
export type PaymentListFilters = { statuses?: string; q?: string };

/**
 * Booking ids of the signed-in client's own bookings whose code or vendor
 * name matches `term`. Two reads because PostgREST cannot OR a parent column
 * with a column of an embedded table in one filter.
 */
async function bookingIdsMatching(term: string, signal?: AbortSignal): Promise<string[]> {
  const pattern = toIlikePattern(term);
  let byCodeQuery = supabase
    .from('bookings')
    .select('id')
    .ilike('reference_no', pattern)
    .limit(200);
  let byVendorQuery = supabase
    .from('bookings')
    .select('id,vendors!inner(business_name)')
    .ilike('vendors.business_name', pattern)
    .limit(200);
  if (signal) {
    byCodeQuery = byCodeQuery.abortSignal(signal);
    byVendorQuery = byVendorQuery.abortSignal(signal);
  }
  const [byCode, byVendor] = await Promise.all([byCodeQuery, byVendorQuery]);
  if (byCode.error) throw byCode.error;
  if (byVendor.error) throw byVendor.error;
  return [
    ...new Set([...(byCode.data ?? []), ...(byVendor.data ?? [])].map((b) => b.id as string)),
  ];
}

/**
 * One page of the signed-in client's payments, newest first by default.
 *
 * Scoped to `payer_id` on purpose. `payments_read` also lets a vendor owner
 * read payments made on their bookings, so without it a person who is both a
 * client and a vendor owner would see their customers' payments in "Your
 * payment history".
 */
export async function fetchPayments(
  uid: string,
  params: PageParams,
  filters: PaymentListFilters,
  signal?: AbortSignal,
): Promise<Paged<PaymentListModel>> {
  let query = supabase
    .from('payments')
    .select(PAYMENT_LIST_SELECT, { count: 'exact' })
    .eq('payer_id', uid);

  const statuses = filters.statuses?.split(',').filter(Boolean) ?? [];
  if (statuses.length) query = query.in('status', statuses);

  const term = filters.q?.trim();
  if (term) {
    const ids = await bookingIdsMatching(term, signal);
    // Inside an `or=(…)` tree commas and parens are syntax, so the reference
    // pattern is double-quoted; quotes and backslashes are dropped from the
    // term first so it cannot close that quote early.
    const safe = term.replace(/["\\]/g, '');
    const clauses = [`provider_ref.ilike."%${safe}%"`];
    if (ids.length) clauses.push(`booking_id.in.(${ids.join(',')})`);
    query = query.or(clauses.join(','));
  }

  if (signal) query = query.abortSignal(signal);
  return paginate<PaymentListModel>(query.throwOnError() as unknown as PageQuery, params, {
    field: 'created_at',
    ascending: false,
  });
}

export function usePayments(params: PageParams, filters: PaymentListFilters) {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    // `['payments']` stays the prefix so existing invalidations still match.
    ...pagedOptions(['payments', uid, filters], params, (signal) =>
      fetchPayments(uid!, params, filters, signal),
    ),
    enabled: !!uid,
  });
}

/**
 * Status, amount and currency of every payment the client has made: the
 * summary strip and the tab counts are computed from these on the client.
 * A client's payment history is short (a few per booking), so three columns
 * of all of it is cheaper than a counts RPC and needs no migration.
 */
export function usePaymentTally() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: ['payments', uid, 'tally'],
    enabled: !!uid,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('payments')
        .select('status,amount,currency')
        .eq('payer_id', uid!)
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []) as PaymentTallyModel[];
    },
  });
}

/**
 * One payment by id, for the page the PSP sends the browser back to.
 *
 * Read through RLS as the signed-in payer, so a payment id lifted from
 * someone else's return link resolves to `null` rather than to their row.
 * The caller owns the polling policy: the return page re-asks on a short,
 * bounded schedule while the IPN is still in flight, and nothing else needs
 * to poll a payment at all.
 */
export function usePaymentById(
  paymentId: string | undefined,
  options: { refetchInterval?: (query: { state: { data?: unknown } }) => number | false } = {},
) {
  return useQuery({
    queryKey: ['payment', paymentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select(
          'id,purpose,booking_id,escrow_id,subscription_id,amount,currency,status,provider,provider_method,provider_ref,failure_reason,paid_at,created_at',
        )
        .eq('id', paymentId!)
        .maybeSingle();
      if (error) throw error;
      return (data as PaymentReturnModel) ?? null;
    },
    enabled: !!paymentId,
    refetchInterval: options.refetchInterval,
  });
}

// ---------- Messaging ----------

/** Query keys the realtime subscription invalidates. Kept here so the hook that
 *  owns the websocket and the hooks that own the data cannot drift apart. */
export const MESSAGING_KEYS = {
  conversations: ['conversations'] as const,
  unread: ['conversation-unread'] as const,
  unreadTotal: ['unread-messages'] as const,
  thread: (id: string) => ['messages', id] as const,
};

// PostgREST infers a row type from the *literal* text of the select, so this
// must stay a single string literal — concatenating it widens the type to
// `string` and the query starts returning `GenericStringError[]`.
const MESSAGE_SELECT =
  'id,sender_id,body,created_at,edited_at,is_system,moderation_status,message_attachments(id,storage_path,file_name,mime_type,size_bytes,scan_status)';

/**
 * The inbox, counterparty and unread count already resolved.
 *
 * One RPC rather than a select plus a second unread query: the counterparty
 * name is not readable from the browser at all (see `ConversationModel`), and
 * once the server is resolving that it may as well return the count it is
 * already positioned to compute. Ordering is applied inside the function.
 */
export function useConversations({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: MESSAGING_KEYS.conversations,
    // The inbox always wants this; the top bar's preview panel only wants it
    // once the user opens the panel. Same key either way, so the page finds a
    // warm cache when the panel got there first.
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_my_conversations');
      if (error) throw error;
      return (data ?? []) as ConversationModel[];
    },
  });
}

/** Single number for the sidebar badge. */
export function useUnreadMessageCount({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: MESSAGING_KEYS.unreadTotal,
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_unread_message_count');
      if (error) throw error;
      return (data as number) ?? 0;
    },
  });
}

/**
 * Vendors this client has actually engaged, merged from bookings and
 * quotations.
 *
 * This is the candidate list for "message a vendor" from the inbox. It is
 * deliberately not every vendor on the platform: a picker over the full
 * marketplace is a search problem that Discover already solves properly, and
 * the overwhelmingly common case is wanting to reach someone you are already
 * dealing with.
 */
export function useEngagedVendors() {
  return useQuery({
    queryKey: ['engaged-vendors'],
    queryFn: async () => {
      const sel = 'vendor:vendor_id(id,business_name,profile_image_url,slug)';
      const [bookings, quotations] = await Promise.all([
        supabase.from('bookings').select(sel).is('deleted_at', null),
        supabase.from('quotations').select(sel),
      ]);

      // A client with five bookings from one vendor should see them once.
      const byId = new Map<string, EngagedVendorModel>();
      for (const row of [...(bookings.data ?? []), ...(quotations.data ?? [])]) {
        const v = (row as { vendor: EngagedVendorModel | EngagedVendorModel[] | null }).vendor;
        const vendor = Array.isArray(v) ? v[0] : v;
        if (vendor?.id) byId.set(vendor.id, vendor);
      }
      return [...byId.values()].sort((a, b) => a.business_name.localeCompare(b.business_name));
    },
  });
}

export function useMessages(conversationId: string) {
  return useQuery({
    queryKey: MESSAGING_KEYS.thread(conversationId),
    // The inbox mounts this before a thread is picked; don't fetch on an empty id.
    enabled: !!conversationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(MESSAGE_SELECT)
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as MessageModel[];
    },
  });
}

// ---------- Reviews ----------

/**
 * Every booking this client may review, with the review when they have left
 * one. The Reviews page is this one read.
 *
 * It replaces a `.from('reviews')` select that could only ever return reviews
 * the client had already written — which was always none, because the product
 * had no composer. Two things made the table read the wrong shape for this
 * page: it cannot see the bookings that are still *owed* a review, and
 * `profiles_self_read` means it cannot resolve anybody's name but your own.
 *
 * One call rather than two because the page shows one list split in two —
 * outstanding and done — and two reads could disagree about which half a
 * booking belongs to the moment a review is submitted.
 */
export function useReviewQueue() {
  return useQuery({
    queryKey: REVIEW_KEYS.queue,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_my_review_queue');
      if (error) throw error;
      return (data ?? []) as ReviewQueueRow[];
    },
  });
}

/**
 * The query keys a review write invalidates.
 *
 * Collected because a submitted review changes four things at once: the
 * client's queue, the vendor profile's review list, the eligibility panel on
 * that profile, and the vendor's `avg_rating`/`review_count` rollup, which is
 * denormalised onto the row every vendor card and the discover grid read.
 * Missing the last one is how a client leaves a five-star review and watches
 * the vendor's score stay where it was.
 */
export const REVIEW_KEYS = {
  queue: ['review-queue'] as const,
  vendorReviews: (vendorId?: string) => ['vendor-reviews', vendorId] as const,
  vendorState: (vendorId?: string) => ['vendor-review-state', vendorId] as const,
};

const VENDOR_REVIEWS_PAGE_SIZE = 10;

/**
 * The written reviews on a vendor's profile, paged.
 *
 * Infinite rather than a flat read: a vendor with four hundred reviews should
 * not send four hundred rows to render the first ten. `total_count` rides on
 * every row, so the "showing 10 of 48" line comes from the same read as the
 * rows it describes.
 */
export function useVendorReviews(vendorId?: string) {
  return useInfiniteQuery({
    queryKey: REVIEW_KEYS.vendorReviews(vendorId),
    enabled: !!vendorId,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc('get_vendor_reviews', {
        p_vendor_id: vendorId!,
        p_limit: VENDOR_REVIEWS_PAGE_SIZE,
        p_offset: pageParam as number,
      });
      if (error) throw error;
      return (data ?? []) as VendorReview[];
    },
    getNextPageParam: (_lastPage, allPages) => {
      // Counted across every page rather than from the last one's length: the
      // offset the next page needs is how many rows are already held, and a
      // short final page would otherwise ask for the wrong one.
      const loaded = allPages.reduce((n, page) => n + page.length, 0);
      const total = allPages[0]?.[0]?.total_count ?? 0;
      return loaded < total ? loaded : undefined;
    },
  });
}

/**
 * Whether this client may review this vendor, and why not when they may not.
 *
 * Always one row, including for a visitor with no booking — the vendor profile
 * needs a sentence for every case, not just the eligible one, which is the
 * whole reason clients thought reviewing was broken.
 */
export function useMyVendorReviewState(vendorId?: string) {
  return useQuery({
    queryKey: REVIEW_KEYS.vendorState(vendorId),
    enabled: !!vendorId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_my_vendor_review_state', {
        p_vendor_id: vendorId!,
      });
      if (error) throw error;
      // `returns table` with one row arrives as a one-element array.
      return ((data ?? [])[0] ?? null) as VendorReviewState | null;
    },
  });
}

/**
 * Submit a new review, or correct an existing one.
 *
 * One mutation for both because the caller's situation decides it — a review id
 * means edit, its absence means create — and the invalidation, the error
 * mapping and the in-flight state are identical either way. Two hooks would be
 * two copies of the four keys below.
 */
export function useSaveReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: ReviewDraft & {
        /** Present when editing. */
        reviewId?: string | null;
        /** Required when creating. */
        bookingId?: string | null;
      },
    ) => {
      const args = {
        p_rating: input.rating,
        p_title: input.title || null,
        p_body: input.body || null,
      };

      const { error } = input.reviewId
        ? await supabase.rpc('update_review', { p_review_id: input.reviewId, ...args })
        : await supabase.rpc('create_review', { p_booking_id: input.bookingId!, ...args });

      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: REVIEW_KEYS.queue }),
        // Broad on purpose: a review belongs to one vendor, but the client may
        // have the profile of that vendor open under either key, and the cost
        // of refetching a cached profile is a round trip nobody is waiting on.
        qc.invalidateQueries({ queryKey: ['vendor-reviews'] }),
        qc.invalidateQueries({ queryKey: ['vendor-review-state'] }),
        // The score is denormalised onto `vendors` by `trg_recalc_rating`, so
        // every surface that reads a vendor row is now stale: the profile
        // header, the discover grid and the cards on the dashboard.
        qc.invalidateQueries({ queryKey: ['vendor'] }),
        qc.invalidateQueries({ queryKey: ['vendors'] }),
      ]);
    },
  });
}

// ---------- Notifications / Profile ----------

export const NOTIFICATIONS_PAGE_SIZE = 25;

const NOTIFICATION_SELECT = 'id,trigger_key,title,body,data,channel,read_at,created_at';

/**
 * The notification feed, paged.
 *
 * Infinite rather than a flat `limit(50)`: the feed is the client's whole
 * history with the platform and a fixed cap silently hid the tail of it. The
 * exact `count` rides along on every page so the summary tiles and tab badges
 * can describe the entire feed while only the first page is in hand.
 */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<NotificationPage> => {
      const from = pageParam * NOTIFICATIONS_PAGE_SIZE;
      const { data, count, error } = await supabase
        .from('notifications')
        .select(NOTIFICATION_SELECT, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, from + NOTIFICATIONS_PAGE_SIZE - 1);
      if (error) throw error;
      const hiddenMessages = await countClientVendorMessageNotifications();
      return {
        rows: (data ?? []) as NotificationModel[],
        total: Math.max(0, (count ?? 0) - hiddenMessages),
        sourceTotal: count ?? 0,
      };
    },
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((n, p) => n + p.rows.length, 0);
      // Stop on a short page too: `total` can shrink under us if rows are
      // purged between requests, and an empty page would otherwise loop.
      if (lastPage.rows.length === 0 || loaded >= lastPage.sourceTotal) return undefined;
      return pages.length;
    },
  });
}

/**
 * The newest few notifications, for the top bar's preview panel.
 *
 * A separate query from the paged feed rather than a read of its first page:
 * that one is an infinite query with an exact `count`, and mounting it in the
 * shell would put the whole feed — and its paging state — behind every screen
 * in the portal to render six rows. Prefixed under `['notifications']` so the
 * feed's existing invalidations refresh this too.
 */
export function useRecentNotifications(
  limit: number,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: ['notifications', 'recent', limit],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select(NOTIFICATION_SELECT)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as NotificationModel[];
    },
  });
}

/** Flip one notification's read state. `read_at = null` puts it back to unread. */
export function useSetNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, read }: { ids: string[]; read: boolean }) => {
      if (ids.length === 0) return;
      // A direct update rather than `mark_notification_read`: that RPC only
      // stamps, and marking something back to unread is half of what makes
      // opening a notification a reversible act. RLS (`notif_update`) already
      // confines the write to the caller's own rows.
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: read ? new Date().toISOString() : null })
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: async () => {
      // Both keys: the feed drives the page, `unread` the sidebar badge.
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['notifications'] }),
        qc.invalidateQueries({ queryKey: ['unread'] }),
      ]);
    },
  });
}

/** Stamp every unread notification for the signed-in user. */
export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('mark_all_notifications_read');
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['notifications'] }),
        qc.invalidateQueries({ queryKey: ['unread'] }),
      ]);
    },
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'id,public_id,full_name,email,phone,phone_e164,whatsapp_opt_out_at,avatar_url,locale,preferred_currency,mfa_enabled,created_at',
        )
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      return (data as ProfileModel) ?? null;
    },
  });
}

/** Query key for the erasure request, so the settings page can invalidate it after filing one. */
export const DELETION_REQUEST_KEY = ['deletion-request'] as const;

/**
 * The account's latest right-to-erasure request, if it has ever made one.
 *
 * Read on the settings page to decide whether to offer the request button or
 * report the state of the request already in the compliance queue.
 */
export function useLatestDeletionRequest() {
  return useQuery({
    queryKey: DELETION_REQUEST_KEY,
    queryFn: fetchLatestDeletionRequest,
  });
}

/**
 * Everything on the dashboard, from `client_dashboard_overview`.
 *
 * Keyed under `['dashboard-counts', …]` on purpose: every mutation that moves a
 * dashboard figure (booking, quote, payment, notification read) already
 * invalidates that prefix, so they keep refreshing this read without each one
 * learning a new key. Errors throw rather than degrading to zeros — a tile
 * reading "0" when the read failed tells the client something false.
 */
export function useClientDashboardOverview(days: number, granularity: 'day' | 'week' | 'month') {
  return useQuery({
    queryKey: ['dashboard-counts', 'overview', days, granularity],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('client_dashboard_overview', {
        p_days: days,
        p_granularity: granularity,
      });
      if (error) throw error;
      return data as ClientDashboardOverviewModel;
    },
    placeholderData: keepPreviousData,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['unread'],
    queryFn: getUnreadNotificationCount,
  });
}

async function countClientVendorMessageNotifications(unreadOnly = false): Promise<number> {
  if (FEATURES.clientVendorMessaging) return 0;
  let query = supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .like('trigger_key', 'message.%')
    .eq('data->>conversation_type', 'client_vendor');
  if (unreadOnly) query = query.is('read_at', null);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function getUnreadNotificationCount(): Promise<number> {
  const [unread, hiddenMessages] = await Promise.all([
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
    countClientVendorMessageNotifications(true),
  ]);
  if (unread.error) throw unread.error;
  return Math.max(0, (unread.count ?? 0) - hiddenMessages);
}

/**
 * The vendors a client can pick from, in a dropdown rather than a grid.
 *
 * WHY NOT `search_vendors_public`
 * The discovery grid's RPC is built for browsing: facets, relevance ranking,
 * window counts, a page size tuned for image-heavy cards. A picker wants none
 * of that and would pay for all of it — and, decisively, its sort whitelist has
 * no alphabetical option. A dropdown ordered by "recommended" is a dropdown
 * where a client who knows the name they want has to read every row to find it.
 *
 * So this reads the table directly and orders by name. `vendors_public_read`
 * (0011) already restricts an authenticated select to `status = 'active'`,
 * `visibility = 'public'` and undeleted rows, so the filter is RLS's job and
 * repeating it here would be a second copy of the rule to keep in step.
 *
 * The list is ordered by the *server*, which matters: sorting a truncated page
 * in the browser would alphabetise whichever rows happened to arrive, not the
 * catalogue. An empty query lists from the top; typing narrows it server-side.
 */
export const VENDOR_LOOKUP_LIMIT = 100;

/**
 * The picker's columns, plus what each vendor actually does.
 *
 * `primary_category_id` and the embedded services are the two halves of
 * `vendor_serves_category` (migration 0901l), read here so the invite dialog can
 * warn when a client is about to ask a makeup artist for photography. Both are
 * already publicly readable for a public vendor (`vendors_public_read`,
 * `vsvc_read`), so this discloses nothing the catalogue does not.
 *
 * The embed is filtered server-side to live, active rows: an archived service
 * is not a capability, and filtering in the browser would ship every vendor's
 * whole service history to power one caption.
 *
 * One literal, not a concatenation — supabase-js infers the row shape from the
 * select as a literal type, and a built string widens it to `string`.
 */
const VENDOR_OPTION_SELECT =
  'id,business_name,base_city,profile_image_url,primary_image_url,primary_category_id,vendor_services(category_id)';

/**
 * A typed search term as a PostgREST `ilike` value.
 *
 * The term goes in raw, and that is the correct answer rather than a lazy one.
 * It is tempting to wrap it in double quotes — PostgREST documents quoting as
 * the escape hatch for values containing reserved characters, and `ilike`
 * appends the pattern to the query string verbatim. Doing so breaks search
 * completely: the quotes are *not* stripped for a single-value operator, so
 * they end up inside the LIKE pattern and it matches nothing, returning a
 * cheerful `200 []`.
 *
 * Quoting is for contexts where commas and parens are structural — `in.(…)`
 * lists, `or=(…)` trees. In `col=ilike.<value>` the value runs to the end of
 * the parameter, so nothing inside it is syntax. Verified against PostgREST
 * directly: `,`, `.`, `:`, `(`, `)` and `"` all match correctly unquoted.
 *
 * `%` and `_` are left alone too. They are LIKE wildcards, not URL syntax, so a
 * client who types one simply gets a broader match — not an error, and not
 * something worth a backslash-escaping scheme to prevent.
 */
function toIlikePattern(term: string): string {
  return `%${term}%`;
}

export function useVendorLookup(query: string) {
  const q = query.trim();

  return useQuery({
    queryKey: ['vendors', 'lookup', q],
    queryFn: async ({ signal }) => {
      let request = supabase
        .from('vendors')
        .select(VENDOR_OPTION_SELECT)
        .order('business_name', { ascending: true })
        // One more than the cap, so the caller can tell a full list from a
        // truncated one without a second count query.
        .limit(VENDOR_LOOKUP_LIMIT + 1);

      // `ilike` rather than `like`: a client typing "sound" should find
      // "Kampala Sound Co". Substring rather than prefix, because half-recalled
      // names are usually recalled from the middle.
      if (q) request = request.ilike('business_name', toIlikePattern(q));

      // Applies to the embedded services, not the vendors: PostgREST scopes a
      // filter on an embedded path to that embed, so a vendor with only
      // archived services still comes back — with an empty `vendor_services`,
      // which is the correct answer rather than a missing row.
      request = request
        .eq('vendor_services.is_active', true)
        .is('vendor_services.deleted_at', null);

      const { data, error } = await request.abortSignal(signal);
      throwIfAborted(signal);
      if (error) throw error;

      const rows = (data ?? []) as VendorOptionModel[];
      return {
        vendors: rows.slice(0, VENDOR_LOOKUP_LIMIT),
        /** More matched than are being shown — the field says so. */
        isTruncated: rows.length > VENDOR_LOOKUP_LIMIT,
      };
    },
    // The catalogue does not move on a dialog's timescale, so reopening the
    // picker is instant rather than a fresh round trip.
    staleTime: 5 * 60 * 1000,
  });
}

// ---------- Payment terms ----------

/**
 * What each payment rail would cost for an amount, before a booking exists.
 *
 * `useEscrowQuote` cannot answer this: it prices a booking row, and the client
 * is choosing their terms precisely because there is no booking yet. Priced on
 * the server for the same reason that one is — commission and the processing
 * fee are charged on top of the agreed amount, and a comparison the browser
 * computed for itself would be a number we invented next to one we charge.
 *
 * Disabled at zero: an unpriced quote has nothing to compare, and a preview
 * reading `UGX 0` beside "Sinnapi service fee" is worse than no preview.
 */
export function usePaymentTermsPreview(
  amount: number | null | undefined,
  currency: string | null | undefined,
  /** The advance the client has settled on, or null for the proposed rate. */
  advanceRate: number | null = null,
  /** What the vendor proposed on the quote — the ceiling for the above. */
  proposedRate: number | null = null,
  enabled = true,
) {
  const value = Number(amount ?? 0);

  return useQuery({
    queryKey: ['payment-terms-preview', value, currency ?? 'UGX', advanceRate, proposedRate],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('payment_terms_preview', {
        p_amount: value,
        p_currency: currency ?? 'UGX',
        p_advance_rate: advanceRate,
        p_proposed_rate: proposedRate,
      });
      if (error) throw error;
      // A `returns table` RPC arrives as an array of one row.
      const row = Array.isArray(data) ? data[0] : data;
      return (row as PaymentTermsPreview) ?? null;
    },
    enabled: enabled && value > 0,
    // Rates live in platform_settings and change on an admin's timescale, not a
    // client's. Refetching them per keystroke of an advance slider would be
    // three requests a second for an answer that has not moved.
    staleTime: 5 * 60 * 1000,
  });
}

// ---------- Escrow detail ----------

/**
 * The escrow behind one booking, or null when the client has not funded it yet.
 *
 * Keyed by booking rather than escrow id because that is what the caller has:
 * the booking page offers escrow before an escrow row exists.
 */
export function useBookingEscrow(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['booking-escrow', bookingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select('*')
        .eq('booking_id', bookingId!)
        .maybeSingle();
      if (error) throw error;
      return (data as EscrowDetailModel) ?? null;
    },
    enabled: !!bookingId,
  });
}

/**
 * The settlement request on one booking, or `null` when the vendor has not
 * asked to be paid yet.
 *
 * Newest first and limited to one. Only one request can be live at a time, but
 * a contested or withdrawn one stays on the record and the vendor may
 * legitimately ask again — the latest row is the one this page is about.
 */
export function useBookingSettlement(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['booking-settlement', bookingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('settlement_requests')
        .select('*')
        .eq('booking_id', bookingId!)
        .order('requested_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as SettlementRequestModel) ?? null;
    },
    enabled: !!bookingId,
  });
}

/** A settlement's visible trail, oldest first — the order it reads in. */
export function useSettlementEvents(requestId: string | undefined) {
  return useQuery({
    queryKey: ['settlement-events', requestId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('settlement_events')
        .select('id,kind,actor_role,amount,note,created_at')
        .eq('request_id', requestId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as SettlementEventModel[];
    },
    enabled: !!requestId,
  });
}

/**
 * What funding this booking would cost, priced by the same server function
 * that performs the charge.
 *
 * Deliberately not computed in the browser: commission and the processing fee
 * are charged on top of the agreed amount, and a preview that disagreed with
 * the charge by even a rounding step would be a trust problem on a money
 * screen. The rail matters because the fee rate differs per provider/method.
 */
export function useEscrowQuote(
  bookingId: string | undefined,
  provider: 'pesapal' | 'paypal',
  method: 'mtn_momo' | 'airtel_money' | 'card',
  enabled = true,
  /**
   * The advance the client has chosen, or null to price at whatever the
   * booking already carries. Re-pricing on the server rather than splitting
   * the total in the browser is what keeps this preview identical to the
   * charge `activate_escrow` will make.
   */
  advanceRate: number | null = null,
) {
  return useQuery({
    queryKey: ['escrow-quote', bookingId, provider, method, advanceRate],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('escrow_price_booking', {
          p_booking_id: bookingId!,
          p_provider: provider,
          p_method: method,
          p_advance_rate: advanceRate,
        })
        .maybeSingle();
      if (error) throw error;
      return (data as EscrowQuoteModel) ?? null;
    },
    enabled: enabled && !!bookingId,
    // Changing the advance or the rail re-queries. Holding the previous quote
    // while the new one lands keeps the figures on screen instead of dropping
    // the client back to skeletons on every adjustment.
    placeholderData: (previous) => previous,
  });
}

/** An escrow's append-only history, newest first. */
export function useEscrowEvents(escrowId: string | undefined) {
  return useQuery({
    queryKey: ['escrow-events', escrowId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('escrow_events')
        .select('id,event_type,amount,metadata,occurred_at')
        .eq('escrow_id', escrowId!)
        .order('occurred_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as EscrowEventModel[];
    },
    enabled: !!escrowId,
  });
}

/**
 * The tranches paid out to the vendor. Clients can see that their vendor was
 * paid and how — the visible half of the escrow promise — but never the
 * destination account, which stays encrypted behind an audited RPC.
 */
export function useEscrowPayouts(escrowId: string | undefined) {
  return useQuery({
    queryKey: ['escrow-payouts', escrowId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payouts')
        .select(
          'id,kind,status,amount,currency,settlement_method,settlement_reference,settled_at,created_at',
        )
        .eq('escrow_id', escrowId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as EscrowPayoutModel[];
    },
    enabled: !!escrowId,
  });
}

/**
 * Open the hosted PSP checkout for a booking.
 *
 * Every figure is derived server-side inside the edge function from the
 * booking being paid for; the browser sends only which booking and which rail.
 * Card details are entered on the provider's own pages and never reach Sinnapi.
 */
export function useStartEscrowPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      idempotencyKey,
      ...input
    }: {
      bookingId: string;
      provider: 'pesapal' | 'paypal';
      method: 'mtn_momo' | 'airtel_money' | 'card';
      /**
       * The conversion the client accepted, on the PayPal rail only. The
       * server re-derives the charge from it rather than re-pricing, so the
       * figure on the confirmation screen is the figure taken. Null on every
       * rail that can charge in shillings directly.
       */
      fxQuoteId?: string | null;
      /**
       * Stable for one checkout attempt, regenerated only when the rail or
       * the advance changes (see `useEscrowCheckout`). A repeat of the same
       * request — a double-tap, a retried fetch — reaches the server with
       * the same key and is handed the checkout it already opened rather
       * than a second one. Sent as a header, not in the body: it describes
       * the request, not the payment, and the function reads it from there.
       */
      idempotencyKey: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: input,
        headers: { 'Idempotency-Key': idempotencyKey },
        timeout: EDGE_FUNCTION_TIMEOUT_MS,
      });
      if (error) {
        // The function returns a typed reason in the body; surface that rather
        // than the generic "Edge Function returned a non-2xx status code".
        const detail = await readFunctionError(error);
        throw new Error(detail);
      }
      return data as {
        paymentId: string;
        escrowId: string;
        checkoutUrl: string;
        /** True when this was the checkout an earlier identical request opened. */
        replayed: boolean;
      };
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['booking-escrow', vars.bookingId] });
      qc.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

/**
 * Price this booking in the currency PayPal can actually charge.
 *
 * A mutation, not a query: it is a deliberate act by the client (tapping Pay
 * on the PayPal rail), it writes a row recording what they were shown, and it
 * locks a rate for a fixed window. Re-running it is a re-quote, never a
 * cache refresh, so it must never fire on a window focus or a remount.
 */
export function useFxQuote() {
  return useMutation({
    mutationFn: async (input: { bookingId: string; advanceRate: number | null }) => {
      const { data, error } = await supabase.functions.invoke('fx-quote', {
        body: input,
        timeout: EDGE_FUNCTION_TIMEOUT_MS,
      });
      if (error) throw new Error(await readFunctionError(error));
      return data as FxQuoteView;
    },
  });
}

/** Human-readable reasons for the failures the escrow RPCs can raise. */
const ESCROW_ERRORS: Record<string, string> = {
  // The browser gave up waiting on the function, not the payer's bank or
  // PayPal — nothing has necessarily failed at the provider. Retrying is
  // exactly the right next step, so it's phrased as one.
  request_timed_out:
    'This is taking longer than expected. Please check your connection and try again.',
  booking_not_confirmed: 'This booking has not been confirmed by the vendor yet.',
  advance_terms_not_accepted: 'Please approve the payment schedule before paying.',
  booking_amount_not_set: 'This booking has no agreed amount yet.',
  escrow_already_active: 'This booking has already been funded.',
  // A checkout for this booking is still open — most often the mobile-money
  // prompt from the first tap is still waiting on the phone. Once it lapses
  // the next Pay opens a fresh one, so "wait" is real advice, not a brush-off.
  payment_already_in_flight:
    'A payment for this booking is already in progress. Check your phone for a payment prompt, ' +
    'or wait a few minutes and try again.',
  paypal_requires_card: 'PayPal only supports card payments.',
  // The conversion the client agreed to timed out while they were deciding.
  // Deliberately not phrased as an error: nothing went wrong and nothing was
  // charged — the rate simply has to be refreshed before we can promise it.
  fx_quote_expired:
    'The exchange rate you were shown has expired. Please get an updated amount and try again.',
  fx_quote_already_used:
    'That amount has already been used for a payment. Please start the payment again.',
  fx_quote_required: 'Please confirm the payment amount before continuing.',
  fx_quote_amount_mismatch:
    'This booking was re-priced while you were paying. Please review the new total and try again.',
  fx_quote_currency_mismatch:
    'This booking was re-priced while you were paying. Please review the new total and try again.',
  fx_rate_unavailable:
    'We cannot convert this amount right now. Please pay by mobile money, or try PayPal again shortly.',
  fx_unsupported_base_currency:
    'This booking cannot be paid by PayPal. Please choose mobile money or card.',
  // The server gave up on one of its own calls and said which — a specific,
  // retryable failure, unlike the browser-side `request_timed_out` above. The
  // payment was already failed server-side before this reached us, so the
  // guard is released and trying again is genuinely safe.
  'timed_out:':
    'That took longer than expected and was cancelled. Nothing was charged — please try again.',
  // A deployment fault, not anything the client can act on. Said plainly
  // rather than dressed up as a transient problem they should retry into.
  paypal_return_url_invalid:
    'PayPal checkout is not configured correctly on our side. Please pay by mobile money, or contact support.',
  paypal_cancel_url_invalid:
    'PayPal checkout is not configured correctly on our side. Please pay by mobile money, or contact support.',
  paypal_callback_url_invalid:
    'PayPal checkout is not configured correctly on our side. Please pay by mobile money, or contact support.',
  advance_rate_out_of_range: 'That advance is outside what your vendor agreed to.',
  advance_rate_above_platform_max: 'That advance is above what Sinnapi allows.',
  booking_not_completed: 'You can confirm the service once the booking is marked complete.',
  forbidden: 'You do not have permission to do that.',
  refund_already_in_progress: 'A refund is already being processed for this booking.',
  // The full-payment guard in `activate_escrow`. Unreachable today — the
  // pricing function computes all four figures and they add up by
  // construction — but a client must never meet a money assertion as a raw
  // Postgres exception, which is exactly the state this path would be in the
  // day the guard starts earning its place.
  partial_payment_not_allowed:
    'This booking has to be paid in full, in one payment. Please contact support — something is ' +
    'wrong with the amounts on this booking and we do not want to charge you the wrong figure.',
  // The booking was cancelled while the client sat on the checkout page.
  not_found: 'This booking is no longer available. It may have been cancelled.',
};

/**
 * The escrow RPCs refuse the same way the quotation and booking ones do, so
 * they are read the same way — see `rpcError.ts` in `@sinnapi/ui`. It matters
 * most here: this path is about money, and `[object Object]` over a payment
 * button is the version of this bug that stops someone from paying.
 */
export function escrowErrorMessage(error: unknown): string {
  return rpcErrorMessage(error, ESCROW_ERRORS);
}

// ---------- Generic RPC mutation helper ----------
export function useRpc(invalidate: string[] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ fn, args }: { fn: string; args: Record<string, unknown> }) => {
      const { data, error } = await supabase.rpc(fn, args);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      invalidate.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}
