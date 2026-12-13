import { PACKAGE_PUBLIC_COLUMNS } from '@sinnapi/ui/molecules';
import type { PackageOfferRow } from '@sinnapi/ui/offers';
import { createAnonClient as createPublicClient } from './supabase/anon';
import { EVENT_LOCATIONS } from './config/site';
import { isLiveFeature, withLiveBullets } from './featureClaims';
import type {
  VendorCardModel,
  VendorDetailModel,
  VendorMediaModel,
  EventCardModel,
  FeaturedVendorModel,
  VendorListingModel,
  VendorSearchFilters,
  VendorSearchPage,
  VendorFacetCounts,
  EventSearchFilters,
  EventSearchPage,
  EventFacetCounts,
  PublicReview,
  PricingPlanModel,
  PlanFeatureModel,
  PackageModel,
  PublicVendorOfferModel,
  PublicOfferModel,
  CategoryOption,
  SuggestionRow,
  RecentActivity,
  VendorPartnerModel,
} from './types';

// Public columns only — vendor email/phone are intentionally excluded everywhere.
const VENDOR_CARD_COLS =
  'id,slug,business_name,base_city,biography,primary_image_url,profile_image_url,starting_price,starting_price_currency,avg_rating,review_count,is_featured';

export type VendorFilters = {
  category?: string;
  region?: string;
  q?: string;
  minRating?: number;
};

export async function getVendors(
  filters: VendorFilters = {},
  limit = 24,
): Promise<VendorCardModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  let query = supa
    .from('vendors')
    .select(VENDOR_CARD_COLS)
    .eq('status', 'active')
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('is_featured', { ascending: false })
    .order('search_weight', { ascending: false })
    .order('avg_rating', { ascending: false })
    .limit(limit);

  if (filters.minRating) query = query.gte('avg_rating', filters.minRating);
  if (filters.q) query = query.ilike('business_name', `%${filters.q}%`);
  // category / region filtering go through join tables; kept simple here.

  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as VendorCardModel[];
}

export async function getVendorBySlug(slug: string): Promise<VendorDetailModel | null> {
  const supa = createPublicClient();
  if (!supa) return null;
  const { data } = await supa
    .from('vendors')
    .select(`${VENDOR_CARD_COLS},website,pricing_model,lead_time,years_in_operation`)
    .eq('slug', slug)
    .eq('status', 'active')
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .maybeSingle();
  return (data as VendorDetailModel) ?? null;
}

/**
 * The vendor's paid partner plan, or null when they are not a current paid
 * partner (or on any failure: the seal is a bonus, never a reason to fail the
 * page). The RPC decides "paid and current", so the page never re-derives it.
 */
export async function getVendorPartner(vendorId: string): Promise<VendorPartnerModel | null> {
  const supa = createPublicClient();
  if (!supa) return null;
  const { data, error } = await supa.rpc('get_vendor_partner_public', { p_vendor_id: vendorId });
  if (error) return null;
  return ((data ?? []) as VendorPartnerModel[])[0] ?? null;
}

/**
 * A vendor's published packages, for the profile page's pricing section.
 *
 * No visibility filter and no vendor-status filter: `qtpl_read` already decides
 * what anon may see, and repeating the rule in the query is how the two come to
 * disagree — one of them gets updated and the other does not. What the query
 * does add is the vendor's own ordering, and the `tier_id is null` scope on the
 * add-on embed. Without that filter every tier line arrives twice, once here
 * and once under its tier, and each tier's total is computed over the whole
 * package.
 *
 * Returns `[]` on failure like every other read in this module: a vendor page
 * that renders without its pricing is worse than one that does not render.
 */
export async function getVendorPackages(vendorId: string): Promise<PackageModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('quote_templates')
    .select(PACKAGE_PUBLIC_COLUMNS)
    .eq('vendor_id', vendorId)
    .is('deleted_at', null)
    .is('quote_template_items.tier_id', null)
    .order('sort_order', { ascending: true });
  return (data ?? []) as unknown as PackageModel[];
}

/**
 * Every live offer on every published package of one vendor, in one read.
 *
 * ONE ROUND TRIP, AND ON THIS SITE THAT IS NOT A MICRO-OPTIMISATION
 * The vendor page is server-rendered, so a per-package read would put six
 * sequential round trips inside the visitor's time-to-first-byte rather than
 * behind a spinner they can watch. `vendor_package_offers` does the fan-out in
 * SQL for exactly that reason.
 *
 * The RPC redacts `code` for a caller with no session — which is every caller
 * here, since this module uses the anon client. That is the whole
 * teaser-public / code-gated arrangement: a visitor sees the saving, the
 * deadline and what it covers, and has to sign in to get the token. Nothing in
 * this file has to remember to strip anything.
 *
 * Returns `[]` on failure like every other read in this module: a vendor page
 * that renders at list price is worse than one that does not render.
 */
export async function getVendorPackageOffers(vendorId: string): Promise<PackageOfferRow[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa.rpc('vendor_package_offers', { p_vendor_id: vendorId });
  return (data ?? []) as PackageOfferRow[];
}

/** What this vendor is running, one row per offer, for the strip on their page. */
export async function getVendorOffers(vendorId: string): Promise<PublicVendorOfferModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa.rpc('vendor_offers', { p_vendor_id: vendorId });
  return (data ?? []) as PublicVendorOfferModel[];
}

/**
 * The public offers directory.
 *
 * The most indexable page this feature produces: real savings, real deadlines,
 * real vendors, and no code anywhere in the payload — `search_public_offers`
 * omits it entirely rather than redacting it, precisely because this result set
 * is meant to be crawled.
 */
export async function searchPublicOffers(
  params: {
    q?: string;
    categoryId?: string | null;
    regionId?: string | null;
    limit?: number;
    offset?: number;
  } = {},
): Promise<{ offers: PublicOfferModel[]; total: number }> {
  const supa = createPublicClient();
  if (!supa) return { offers: [], total: 0 };

  const { data } = await supa.rpc('search_public_offers', {
    p_search: params.q?.trim() || null,
    p_category_id: params.categoryId ?? null,
    p_region_id: params.regionId ?? null,
    p_limit: params.limit ?? 24,
    p_offset: params.offset ?? 0,
  });

  const offers = (data ?? []) as PublicOfferModel[];
  // The count rides on every row as a window function, so the page and its
  // total come from one scan and cannot disagree with each other.
  return { offers, total: Number(offers[0]?.total_count ?? 0) };
}

export async function getVendorMedia(vendorId: string): Promise<VendorMediaModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('vendor_media')
    .select('id,media_type,url,caption')
    .eq('vendor_id', vendorId)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true });
  return (data ?? []) as VendorMediaModel[];
}

export async function getVendorReviews(vendorId: string, limit = 20): Promise<PublicReview[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('reviews')
    .select('id,rating,title,body,created_at')
    .eq('vendor_id', vendorId)
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as PublicReview[];
}

export async function getAllVendorSlugs(): Promise<string[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('vendors')
    .select('slug')
    .eq('status', 'active')
    .eq('visibility', 'public')
    .is('deleted_at', null);
  return (data ?? []).map((v: { slug: string }) => v.slug);
}

/**
 * Public event columns. The occasion is embedded rather than selected, because
 * `events` holds only `event_type_id` now — the vocabulary lives in the
 * `event_types` table an admin manages (migration 20260814000001).
 */
const EVENT_CARD_COLS =
  'id,title,description,event_type:event_types(key,name),event_date,location,budget_min,budget_max,currency,cover_image_url,source';

/** The embedded row PostgREST returns for `event_type:event_types(key,name)`. */
type EventRow = Omit<EventCardModel, 'event_type' | 'event_type_name'> & {
  event_type: { key: string; name: string } | null;
};

/**
 * Flattens the embedded occasion onto the card model, so a table read and the
 * RPC reads below hand callers the identical shape — `event_type` the key,
 * `event_type_name` the label. Without this the two paths would disagree and
 * every consumer would have to know which one produced its event.
 */
function toEventCard(row: EventRow): EventCardModel {
  const { event_type: type, ...rest } = row;
  return { ...rest, event_type: type?.key ?? null, event_type_name: type?.name ?? null };
}

export async function getEvents(limit = 24): Promise<EventCardModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('events')
    .select(EVENT_CARD_COLS)
    .eq('status', 'published')
    .eq('is_public', true)
    .is('deleted_at', null)
    .order('event_date', { ascending: false })
    .limit(limit);
  return ((data ?? []) as unknown as EventRow[]).map(toEventCard);
}

export async function getEventById(id: string): Promise<EventCardModel | null> {
  const supa = createPublicClient();
  if (!supa) return null;
  const { data } = await supa
    .from('events')
    .select(EVENT_CARD_COLS)
    .eq('id', id)
    .eq('status', 'published')
    .eq('is_public', true)
    .is('deleted_at', null)
    .maybeSingle();
  return data ? toEventCard(data as unknown as EventRow) : null;
}

/** {key,name} pairs for a reference lookup (categories/regions). */
export type ReferenceOption = { key: string; name: string };

const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/**
 * Service categories (public read) — powers the vendor application form.
 *
 * Active only: a category an admin has switched off is not something a new
 * vendor can apply for. Sorted alphabetically by display name (not the admin
 * `sort_order`) so applicants can scan the list; sorted here rather than with
 * `.order('name')` so the result does not depend on the database collation.
 *
 * A failed request throws rather than resolving to `[]`, for the same reason as
 * `searchPublicVendors`: an empty list would read as "no services exist" and
 * the form could never show its retry state. Missing env still degrades quietly.
 */
export async function getServiceCategories(): Promise<ReferenceOption[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa
    .from('service_categories')
    .select('key,name')
    .eq('is_active', true);
  if (error) throw error;
  return ((data ?? []) as ReferenceOption[]).sort((a, b) => byName.compare(a.name, b.name));
}

/**
 * Service categories with their ids as well as their keys.
 *
 * `getServiceCategories` returns `key`/`name` because the vendor directory
 * filters on a key — a readable segment in a URL people share. The offers
 * directory has to pass an `id` to `search_public_offers`, so it needs both:
 * the key stays in the URL and is resolved to an id here, server-side, which is
 * what keeps `/offers?category=photography` indexable rather than
 * `/offers?category=3f2b…`.
 */
export async function getServiceCategoryOptions(): Promise<CategoryOption[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('service_categories')
    .select('id,key,name')
    .eq('is_active', true);
  // A–Z by name everywhere (2026-12-13), with the same collator as
  // `getServiceCategories` so the order doesn't depend on DB collation.
  return ((data ?? []) as CategoryOption[]).sort((a, b) => byName.compare(a.name, b.name));
}

/**
 * The occasions the events page can filter by, straight from `event_types`.
 *
 * Replaces a hardcoded `EVENT_TYPES` list that had already drifted from what
 * the admin portal writes — it offered `corporate`, `concert` and
 * `product_launch`, which nothing has ever written, while missing
 * `introduction`, `company_event` and `fundraising`, which are the occasions a
 * visitor is actually browsing for. Picking one of the phantom tokens returned
 * an empty grid with no explanation.
 *
 * Active types only: this is a picker, and a retired occasion has no business
 * in it. `key` is the token `search_events_public` matches and the URL carries.
 */
export async function getEventTypes(): Promise<ReferenceOption[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('event_types')
    .select('key,name')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  return (data ?? []) as ReferenceOption[];
}

/** Service regions (public read) — powers the vendor application form. */
export async function getServiceRegions(): Promise<ReferenceOption[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('service_regions')
    .select('key,name')
    .order('sort_order', { ascending: true });
  return (data ?? []) as ReferenceOption[];
}

// =====================================================================
// RPC-backed reads
// Server-side functions (see supabase/migrations/20260722000001_public_home_rpc.sql)
// that own their own projection, ordering and limit clamping. Preferred over the
// table selects above wherever a read needs joined data or a ranking rule the
// client shouldn't be restating.
// =====================================================================

/**
 * Featured vendors for the home spotlight rail, with their service categories
 * joined server-side. Ordering (editorial weight → rating → reviews) lives in
 * the function, so every surface that shows featured vendors ranks identically.
 */
export async function listFeaturedVendors(limit = 24): Promise<FeaturedVendorModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa.rpc('list_featured_vendors_public', { p_limit: limit });
  if (error) return [];
  return (data ?? []) as FeaturedVendorModel[];
}

/**
 * Published public events, upcoming-soonest first. Same feed the /events page
 * shows, trimmed to whatever the caller can display.
 */
export async function listPublicEvents(limit = 6): Promise<EventCardModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa.rpc('list_public_events', { p_limit: limit });
  if (error) return [];
  return (data ?? []) as EventCardModel[];
}

/** How many cards the vendor grid pulls per page. The RPC clamps above 48. */
export const VENDOR_PAGE_SIZE = 24;

/** Maps our camelCase filter object onto the RPC's `p_`-prefixed arguments. */
function toVendorRpcArgs(filters: VendorSearchFilters) {
  return {
    p_q: filters.q ?? null,
    p_category: filters.category ?? null,
    p_region: filters.region ?? null,
    p_price_min: filters.priceMin ?? null,
    p_price_max: filters.priceMax ?? null,
    p_min_rating: filters.minRating ?? null,
  };
}

/** A `search_vendors_public` row: the listing model plus the window count. */
type VendorSearchRow = VendorListingModel & { total_count: number };

/**
 * One page of the public vendor grid. Search, facets, sorting and paging all
 * resolve inside `search_vendors_public`, so this is a single round trip over
 * the whole marketplace rather than a slice narrowed after the fact.
 *
 * Isomorphic by design: the server prefetches page 0 for the first paint and
 * the browser fetches every page after it through this exact function, which is
 * what lets TanStack Query hydrate the server's result instead of refetching it.
 *
 * `total` rides on every row as a window count, so an empty page legitimately
 * reports 0 — there is no separate count query to fall out of sync.
 *
 * A failed request throws rather than resolving to an empty page. Returning
 * `{ vendors: [], total: 0 }` made every caller read a network failure as "the
 * marketplace is empty": the grid's `isError` could never become true, so its
 * error state and Try again button were unreachable and a dropped connection
 * rendered as "No vendors listed yet". Throwing is also what lets TanStack Query
 * retry, and what stops the ISR category/region pages from prerendering — and
 * getting indexed as — empty listings. A revalidation that throws keeps serving
 * the last good page.
 *
 * Missing env is different and still degrades quietly: that is a deployment
 * without Supabase configured, not a request that failed.
 */
export async function searchPublicVendors(
  filters: VendorSearchFilters = {},
  { offset = 0, limit = VENDOR_PAGE_SIZE, excludeFeatured = false } = {},
): Promise<VendorSearchPage> {
  const supa = createPublicClient();
  if (!supa) return { vendors: [], total: 0, offset };

  const { data, error } = await supa.rpc('search_vendors_public', {
    ...toVendorRpcArgs(filters),
    p_sort: filters.sort ?? 'recommended',
    p_exclude_featured: excludeFeatured,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;

  const rows = (data ?? []) as VendorSearchRow[];
  return {
    // Strip the window count so the card model stays the card model.
    vendors: rows.map(({ total_count: _total, ...vendor }) => vendor),
    total: rows[0]?.total_count ?? 0,
    offset,
  };
}

/**
 * Result counts for every category and region option under the *current*
 * filters, so the filter controls can show "Photographer (24)" and disable the
 * options that lead to an empty grid. Each facet ignores its own selection —
 * see `count_vendor_facets_public`.
 *
 * Absent keys mean zero, so callers should read through `?? 0` rather than
 * expecting an entry per option.
 *
 * Throws on failure, for the same reason the grid does — but the consequence is
 * gentler here: the toolbar treats absent counts as "this facet isn't counted"
 * and renders plain, fully-enabled options, so a counts outage costs the
 * labels rather than the ability to filter.
 */
export async function getVendorFacetCounts(
  filters: VendorSearchFilters = {},
): Promise<VendorFacetCounts> {
  const empty: VendorFacetCounts = { category: {}, region: {} };
  const supa = createPublicClient();
  if (!supa) return empty;

  const { data, error } = await supa.rpc('count_vendor_facets_public', toVendorRpcArgs(filters));
  if (error) throw error;

  return ((data ?? []) as { facet: keyof VendorFacetCounts; key: string; count: number }[]).reduce(
    (acc, row) => {
      if (acc[row.facet]) acc[row.facet][row.key] = Number(row.count);
      return acc;
    },
    { category: {}, region: {} } as VendorFacetCounts,
  );
}

/** How many cards the events grid pulls per page. The RPC clamps above 48. */
export const EVENT_PAGE_SIZE = 24;

/** Maps our camelCase filter object onto the RPC's `p_`-prefixed arguments. */
function toEventRpcArgs(filters: EventSearchFilters) {
  return {
    p_q: filters.q ?? null,
    p_type: filters.type ?? null,
    p_source: filters.source ?? null,
    p_location: filters.location ?? null,
    p_budget_min: filters.budgetMin ?? null,
    p_budget_max: filters.budgetMax ?? null,
    // Sent as the band token, not a date — see `EventSearchFilters`.
    p_when: filters.when ?? null,
  };
}

/** A `search_events_public` row: the card model plus the window count. */
type EventSearchRow = EventCardModel & { total_count: number };

/**
 * One page of the public events grid. Search, facets, sorting and paging all
 * resolve inside `search_events_public`, so this is a single round trip over the
 * whole feed rather than a slice narrowed after the fact — which is what the
 * page did before, and why searching only ever searched the first 24 rows.
 *
 * Isomorphic by design: the server prefetches page 0 for the first paint and the
 * browser fetches every page after it through this exact function, which is what
 * lets TanStack Query hydrate the server's result instead of refetching it.
 *
 * `total` rides on every row as a window count, so an empty page legitimately
 * reports 0 — there is no separate count query to fall out of sync.
 */
export async function searchPublicEvents(
  filters: EventSearchFilters = {},
  { offset = 0, limit = EVENT_PAGE_SIZE } = {},
): Promise<EventSearchPage> {
  const supa = createPublicClient();
  if (!supa) return { events: [], total: 0, offset };

  const { data, error } = await supa.rpc('search_events_public', {
    ...toEventRpcArgs(filters),
    p_sort: filters.sort ?? 'soonest',
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;

  const rows = (data ?? []) as EventSearchRow[];
  return {
    // Strip the window count so the card model stays the card model.
    events: rows.map(({ total_count: _total, ...event }) => event),
    total: rows[0]?.total_count ?? 0,
    offset,
  };
}

/**
 * Result counts for every occasion, source, town and date band under the
 * *current* filters, so the filter controls can show "Wedding (24)" and disable
 * the options that lead to an empty grid. Each facet ignores its own selection —
 * see `count_event_facets_public`.
 *
 * The town list is passed in rather than derived server-side: `events.location`
 * is free text, so the RPC has no discrete keys to group by and counts the
 * curated tokens by containment instead.
 *
 * Absent keys mean zero, so callers should read through `?? 0` rather than
 * expecting an entry per option.
 */
export async function getEventFacetCounts(
  filters: EventSearchFilters = {},
): Promise<EventFacetCounts> {
  const empty: EventFacetCounts = { type: {}, source: {}, location: {}, when: {} };
  const supa = createPublicClient();
  if (!supa) return empty;

  const { data, error } = await supa.rpc('count_event_facets_public', {
    ...toEventRpcArgs(filters),
    p_locations: EVENT_LOCATIONS,
  });
  if (error) throw error;

  return ((data ?? []) as { facet: keyof EventFacetCounts; key: string; count: number }[]).reduce(
    (acc, row) => {
      if (acc[row.facet]) acc[row.facet][row.key] = Number(row.count);
      return acc;
    },
    { type: {}, source: {}, location: {}, when: {} } as EventFacetCounts,
  );
}

/**
 * The live subscription catalogue for the /pricing cards. One object per tier
 * with both billing cycles already resolved, so flipping the billing toggle is
 * a render, not a request.
 *
 * Throws on failure rather than resolving to `[]`, for the same reason the
 * vendors grid does — and the stakes are higher here. A pricing page that
 * silently degrades to "no plans" on a dropped connection is indistinguishable
 * from a business with nothing to sell, and it would make the section's error
 * state unreachable. Throwing also lets TanStack Query retry, and stops an ISR
 * revalidation from replacing a good snapshot with an empty one.
 *
 * Missing env stays quiet, as everywhere else: that is a deployment without
 * Supabase configured, not a request that failed.
 */
export async function listPricingPlans(limit = 12): Promise<PricingPlanModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa.rpc('list_pricing_plans_public', { p_limit: limit });
  if (error) throw error;
  return ((data ?? []) as PricingPlanModel[]).map(withLiveBullets);
}

/**
 * Structured capability flags for every active plan, powering the feature
 * comparison matrix. Flat `(plan_key, feature_key, value)` triples — the table
 * groups and labels them, because that is display, not data.
 */
export async function listPlanFeatures(): Promise<PlanFeatureModel[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa.rpc('list_plan_features_public');
  if (error) throw error;
  return ((data ?? []) as PlanFeatureModel[]).filter(isLiveFeature);
}

/**
 * Shortest query the suggestion RPC will answer.
 *
 * One letter matches a large slice of the marketplace, which is a useless
 * dropdown and an expensive scan, so both ends enforce the floor: the client
 * so it never makes the request, the function so a caller that is not this
 * client cannot either.
 */
export const SUGGEST_MIN_CHARS = 2;

/**
 * Type-ahead rows for the navbar search: a few vendors, then a few events.
 *
 * Deliberately not `searchPublicVendors` with a small limit. That RPC pages,
 * window-counts and decorates each row with its category array for a result
 * grid, which is a lot of work to repeat on a debounce; and its text predicate
 * cannot answer the case this feature exists for — it matches `search_tsv` as
 * a prefix query, so an over-typed word ("photographer" against a vendor
 * listed as "… Photography") returns nothing. `search_suggestions_public`
 * falls back to trigram word-similarity for exactly that.
 *
 * Below the floor it resolves to `[]` without a round trip, so the caller can
 * keep the query mounted and let the key change do the work.
 *
 * Returns `[]` on failure rather than throwing, unlike the grid reads. A
 * dropdown is an accelerator, not the page: a suggestion outage should leave
 * the visitor with a search box that still submits, not an error state
 * hanging under the navbar.
 */
export async function getSearchSuggestions(
  q: string,
  { vendorLimit = 6, eventLimit = 4 } = {},
): Promise<SuggestionRow[]> {
  const term = q.trim();
  if (term.length < SUGGEST_MIN_CHARS) return [];

  const supa = createPublicClient();
  if (!supa) return [];

  const { data, error } = await supa.rpc('search_suggestions_public', {
    p_q: term,
    p_vendor_limit: vendorLimit,
    p_event_limit: eventLimit,
  });
  if (error) return [];
  return (data ?? []) as SuggestionRow[];
}

/**
 * Recent real activity for the site-wide toast (`list_recent_activity_public`,
 * migration 20261202000001): anonymised bookings and 4★+ reviews only.
 * Returns `[]` on failure — the toast is decoration, and no rows simply means
 * it never appears. Never pad this with invented entries.
 */
export async function listRecentActivity(limit = 8): Promise<RecentActivity[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data, error } = await supa.rpc('list_recent_activity_public', { p_limit: limit });
  if (error) return [];
  return (data ?? []) as RecentActivity[];
}

// =====================================================================
// Sitemap reads — URL plus the row's real last-modified time, so `<lastmod>`
// tells crawlers the truth (Google ignores lastmod on sites where it is always
// "now", which is what every entry used to say).
// =====================================================================

export type SitemapRow = { key: string; updated_at: string | null };

export async function getVendorSitemapRows(): Promise<SitemapRow[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('vendors')
    .select('slug,updated_at')
    .eq('status', 'active')
    .eq('visibility', 'public')
    .is('deleted_at', null);
  return ((data ?? []) as { slug: string; updated_at: string | null }[]).map((v) => ({
    key: v.slug,
    updated_at: v.updated_at,
  }));
}

export async function getEventSitemapRows(limit = 1000): Promise<SitemapRow[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('events')
    .select('id,updated_at')
    .eq('status', 'published')
    .eq('is_public', true)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
    .limit(limit);
  return ((data ?? []) as { id: string; updated_at: string | null }[]).map((e) => ({
    key: e.id,
    updated_at: e.updated_at,
  }));
}

export type VendorImageRow = {
  slug: string;
  business_name: string;
  images: { url: string; caption: string | null }[];
};

/**
 * Every public portfolio image, grouped by vendor page — the image sitemap.
 * Inner-joined on the vendor so a hidden or removed vendor's photos never leak.
 */
export async function getVendorImageSitemapRows(): Promise<VendorImageRow[]> {
  const supa = createPublicClient();
  if (!supa) return [];
  const { data } = await supa
    .from('vendor_media')
    .select('url,caption,vendor:vendors!inner(slug,business_name,status,visibility,deleted_at)')
    .eq('media_type', 'image')
    .is('deleted_at', null)
    .eq('vendor.status', 'active')
    .eq('vendor.visibility', 'public')
    .is('vendor.deleted_at', null)
    .order('sort_order', { ascending: true })
    .limit(20000);

  type Row = {
    url: string | null;
    caption: string | null;
    vendor: { slug: string; business_name: string } | null;
  };
  const bySlug = new Map<string, VendorImageRow>();
  for (const row of (data ?? []) as unknown as Row[]) {
    if (!row.url || !row.vendor) continue;
    const entry = bySlug.get(row.vendor.slug) ?? {
      slug: row.vendor.slug,
      business_name: row.vendor.business_name,
      images: [],
    };
    // Google reads at most 1,000 images per page entry.
    if (entry.images.length < 1000) entry.images.push({ url: row.url, caption: row.caption });
    bySlug.set(row.vendor.slug, entry);
  }
  return [...bySlug.values()];
}
