// Client-portal read models. These describe the shapes returned by the
// queries in src/hooks/queries.ts. The Supabase client is untyped, so each
// query asserts one of these shapes ONCE at the data boundary.

import type { BookingPaymentWindowFields } from '@sinnapi/ui';

// Embedded (to-one) relations as returned by PostgREST. Use one<T>() at call
// sites to normalize the object-or-array shape.
export type VendorRefModel = {
  business_name: string;
  slug: string | null;
  primary_image_url: string | null;
  /**
   * The account that owns the vendor. Not shown anywhere: it is the key the
   * vendor's contact details are looked up by, through `get_profile_directory`,
   * because the vendor's own profile row is not readable from this portal.
   */
  owner_id: string | null;
};

/**
 * A counterparty resolved through `get_profile_directory`, the same shape the
 * vendor portal uses. `phone` stays null until the engagement is
 * live, which `contact_visible` reports — null with `false` means "not yet".
 */
export type DirectoryProfile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  contact_visible: boolean;
};

export type VendorNameRefModel = {
  business_name: string;
};

export type VendorNameSlugRefModel = {
  business_name: string;
  slug: string | null;
};

export type BookingRefModel = {
  reference_no: string | null;
};

// ---------- Vendors ----------
export type VendorCardModel = {
  id: string;
  slug: string;
  business_name: string;
  base_city: string | null;
  primary_image_url: string | null;
  profile_image_url: string | null;
  starting_price: number | null;
  starting_price_currency: string | null;
  avg_rating: number;
  review_count: number;
  is_featured: boolean;
};

export type VendorDetailModel = VendorCardModel & {
  biography: string | null;
  website: string | null;
  pricing_model: string | null;
  lead_time: string | null;
  years_in_operation: string | null;
};

/**
 * A vendor's published package, as a client reads one.
 *
 * The field names are the column names because that is what PostgREST returns,
 * and because `@sinnapi/ui`'s `QuotePackageLike` — the shape every app prices
 * and renders from — is defined against those names. Renaming here would mean
 * mapping on the way into every component that reads one.
 *
 * No moderation columns: the read policy would refuse them to a client, and
 * whether a package was taken down is not a client's business — an unpublished
 * package simply is not there.
 */
export type PackageLineModel = {
  id: string;
  tier_id: string | null;
  description: string;
  quantity: number | string | null;
  unit_price: number | string | null;
  unit_label: string | null;
  notes: string | null;
  is_optional: boolean | null;
  sort_order: number | null;
};

export type PackageTierModel = {
  id: string;
  name: string;
  description: string | null;
  is_recommended: boolean | null;
  discount_rate: number | string | null;
  sort_order: number | null;
  quote_template_items: PackageLineModel[] | null;
};

export type PackageModel = {
  id: string;
  vendor_id: string;
  name: string;
  summary: string | null;
  notes: string | null;
  currency: string | null;
  cover_image_url: string | null;
  vendor_service_id: string | null;
  category_id: string | null;
  /** How this package is charged — null on any published before 0823c. */
  pricing_model: string | null;
  inclusions: string[] | null;
  exclusions: string[] | null;
  lead_time_days: number | null;
  tax_rate: number | string | null;
  tax_inclusive: boolean | null;
  valid_days: number | null;
  advance_rate: number | string | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;
  visibility: 'private' | 'public' | null;
  is_active: boolean | null;
  published_at: string | null;
  sort_order: number | null;
  quote_template_tiers: PackageTierModel[] | null;
  /** Only the shared add-ons: the read scopes this with `tier_id=is.null`. */
  quote_template_items: PackageLineModel[] | null;
};

/**
 * One portfolio item from `vendor_media`. `media_type` is the DB enum, so the
 * two values are exhaustive. `url` is nullable in the table (a row can exist
 * with only a storage path), so anything without one is dropped before render.
 */
export type VendorMediaModel = {
  id: string;
  media_type: 'image' | 'video';
  url: string | null;
  caption: string | null;
  is_primary: boolean;
  sort_order: number;
};

/**
 * A row from `search_vendors_public` — the card model plus the categories the
 * vendor sells under. `categories` is the primary category and every active
 * service category, already de-duplicated and alphabetised by the RPC; it is
 * always an array, never null.
 */
export type VendorSearchCardModel = VendorCardModel & {
  biography: string | null;
  categories: string[];
  /**
   * The card's cover: the vendor's starred portfolio image, else their first
   * (`_vendor_cover_url`). Null when they have no photos — the card then
   * shows the logo, then initials.
   */
  cover_image_url: string | null;
  /** Current paid plan key ('elite', 'professional', …) or null. Drives the Partner seal. */
  partner_plan: string | null;
};

/** Orderings `search_vendors_public` whitelists. Anything else falls back server-side. */
export type VendorSortKey =
  | 'recommended'
  | 'rating'
  | 'reviews'
  | 'price_asc'
  | 'price_desc'
  | 'newest';

/**
 * Everything that narrows the discovery grid, in the numeric form the RPC
 * takes. Band tokens ('8m_plus', '4_5') are resolved to these bounds in
 * `pages/discover/schema/filters.ts`, so the grid and the facet counts can
 * never disagree about what a band means.
 */
export type VendorSearchFilters = {
  q?: string;
  category?: string;
  region?: string;
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  sort?: VendorSortKey;
  /** Narrow to the signed-in client's saved vendors. */
  savedOnly?: boolean;
  /**
   * Leave featured/partner vendors out of the grid — set while the Featured
   * rail above it is showing them, so no vendor appears twice.
   */
  excludeFeatured?: boolean;
};

/** One page of the discovery grid, plus the size of the whole filtered set. */
export type VendorSearchPage = {
  vendors: VendorSearchCardModel[];
  total: number;
  offset: number;
};

/**
 * Result counts per facet option under the current filters. Absent keys mean
 * zero — read through `?? 0` rather than expecting an entry per option.
 */
export type VendorFacetCounts = {
  category: Record<string, number>;
  region: Record<string, number>;
};

/** A reference-table row backing a filter dropdown (`service_categories`/`service_regions`). */
export type FilterRefModel = {
  id: string;
  key: string;
  name: string;
};

/**
 * A vendor as one row of a picker: enough to recognise them by, nothing more.
 *
 * Deliberately not `VendorSearchCardModel`. That shape carries ratings, prices
 * and categories because a discovery card renders them; a dropdown row shows a
 * name, a city and an avatar, and selecting one yields an id. Asking for the
 * card's columns here would transfer a payload the picker throws away.
 */
export type VendorOptionModel = {
  id: string;
  business_name: string;
  base_city: string | null;
  profile_image_url: string | null;
  primary_image_url: string | null;
  /** The category the vendor was approved under. */
  primary_category_id: string | null;
  /** Their live, active services — the other half of what they can quote for. */
  vendor_services: { category_id: string | null }[] | null;
};

// ---------- Bookings ----------
export type BookingListModel = {
  id: string;
  reference_no: string | null;
  status: string;
  event_date: string | null;
  amount: number | null;
  currency: string | null;
  /** Enough for the list to say how a booking is being paid, and whether the
   *  vendor has agreed to it — the two facts a client scans this table for. */
  payment_type: string | null;
  payment_terms_status: string | null;
  vendor_id: string | null;
  vendors: VendorRefModel | VendorRefModel[] | null;
} & BookingPaymentWindowFields;

/**
 * The quotation a booking was made from, embedded on the booking read.
 *
 * Everything a client needs to answer "does this booking match what I agreed
 * to?" without leaving the page — the header fields, the money columns and the
 * priced lines. `quotations_read` already allows this: the client is the
 * `client_id` on the quote, so no RPC is involved and no new grant was needed.
 *
 * Absent on bookings placed straight against a service, which never had one.
 */
export type BookingQuotationModel = {
  id: string;
  reference_no: string | null;
  status: string;
  currency: string | null;
  subtotal: number | null;
  discount_total: number | null;
  tax_total: number | null;
  total: number | null;
  valid_until: string | null;
  request_details: string | null;
  version_no: number | null;
  advance_rate: number | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;
  sent_at: string | null;
  responded_at: string | null;
  created_at: string | null;
  quotation_items: QuotationItemModel[] | null;
};

/**
 * The event a booking hangs off, when it was made from one.
 *
 * `payment_type` here outranks the booking's own: where the client set a rail
 * across the event, `payment_terms_from_event` is true on the booking and
 * neither party can renegotiate it.
 */
export type BookingEventModel = {
  id: string;
  title: string | null;
  event_date: string | null;
  location: string | null;
  payment_type: string | null;
  payment_terms_note: string | null;
};

// useBooking selects '*' plus the vendor, the quotation with its line items,
// and the event the booking hangs off.
export type BookingDetailModel = {
  id: string;
  reference_no: string | null;
  status: string;
  event_date: string | null;
  /** Postgres `time` values ("14:00:00"); either end may be absent. */
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  amount: number | null;
  currency: string | null;
  /** The payment rail — `escrow` or `direct` (off platform). */
  payment_type: string | null;
  /**
   * How far the terms conversation has got: the client proposes a rail when the
   * booking is created, and the vendor accepts, declines or counters it. Read
   * through `readPaymentTerms` rather than compared to string literals here.
   */
  payment_terms_status: string | null;
  payment_terms_counter: string | null;
  payment_terms_note: string | null;
  /** Set on the event, so not this booking's to renegotiate. */
  payment_terms_from_event: boolean | null;
  /** Advance schedule agreed on the quotation; null on older bookings. */
  advance_rate: number | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;
  /** The client's explicit consent — escrow cannot be funded without it. */
  advance_terms_accepted_at: string | null;
  cancellation_reason: string | null;
  /** When the event was marked as under way. Null until either party starts it. */
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  vendor_id: string | null;
  /** Null on a booking placed straight against a service. */
  quotation_id: string | null;
  event_id: string | null;
  vendors: VendorRefModel | VendorRefModel[] | null;
  quotations: BookingQuotationModel | BookingQuotationModel[] | null;
  events: BookingEventModel | BookingEventModel[] | null;
  /**
   * The clock the client has to fund this booking. Read through
   * `readPaymentWindow` rather than compared to `new Date()` here — the
   * precedence between the deadline and an admin's extension, and the
   * difference between a passed clock and a flagged one, both live in that
   * module and neither is obvious from the column names.
   */
} & BookingPaymentWindowFields;

/**
 * One entry of a booking's status trail. Written by a trigger on insert and on
 * every status change, so a booking always has at least its `requested` row.
 * `from_status` is null on that first entry.
 */
export type BookingStatusEventModel = {
  id: string;
  from_status: string | null;
  to_status: string;
  reason: string | null;
  occurred_at: string;
};

// ---------- Quotations ----------
export type QuotationListModel = {
  id: string;
  reference_no: string | null;
  status: string;
  total: number | null;
  currency: string | null;
  valid_until: string | null;
  created_at: string;
  vendor_id: string | null;
  vendors: VendorNameSlugRefModel | VendorNameSlugRefModel[] | null;
};

/** A row of the Quotations list, which also shows the event's date. */
export type QuotationListRowModel = QuotationListModel & {
  /** The quote's own event date (package orders) or the linked event's.
   *  Resolved by `search_quotations`; `null` when the request names no date. */
  event_on: string | null;
};

/**
 * A quote as the vendor profile lists it: the list row plus the event it was
 * written for, so two quotes with the same vendor can be told apart.
 */
export type VendorQuotationModel = Omit<QuotationListModel, 'vendors'> & {
  events: QuotationEventRefModel | QuotationEventRefModel[] | null;
};

export type QuotationEventRefModel = {
  title: string | null;
  event_date: string | null;
};

/** One priced line of a quote. Absent on a quote the vendor has not built yet. */
export type QuotationItemModel = {
  id: string;
  description: string | null;
  quantity: number | null;
  unit_price: number | null;
  line_total: number | null;
  sort_order: number | null;
};

// useQuotation selects '*' plus the vendor, the line items and the linked event.
export type QuotationDetailModel = {
  id: string;
  reference_no: string | null;
  status: string;
  currency: string | null;
  subtotal: number | null;
  discount_total: number | null;
  tax_total: number | null;
  total: number | null;
  valid_until: string | null;
  request_details: string | null;
  version_no: number | null;
  /** Advance schedule the vendor proposed with the quote; null until sent. */
  advance_rate: number | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;
  sent_at: string | null;
  responded_at: string | null;
  created_at: string;
  vendor_id: string | null;
  event_id: string | null;
  vendors: VendorRefModel | VendorRefModel[] | null;
  /**
   * Which lifecycle this quote is on. `'package'` means the client ordered a
   * published tier at its published price and is waiting on the vendor to
   * approve it — not to price it. See migration 0903a.
   */
  quote_origin: string | null;
  /** The date the client gave when ordering. Null on a bespoke request. */
  event_date: string | null;
  /** Where it is. Required by both request RPCs; null on rows written before 0903f. */
  event_address: string | null;
  event_type_id: string | null;
  event_types: { id: string; name: string } | { id: string; name: string }[] | null;
  quotation_items: QuotationItemModel[] | null;
  events: EventRefModel | EventRefModel[] | null;
};

export type EventRefModel = {
  id: string;
  title: string | null;
  event_date: string | null;
  /**
   * Terms set across the whole event. Where this is set, a booking made from
   * this quote inherits it and the client cannot choose — which the booking
   * dialog has to know before it offers a choice it would then override.
   */
  payment_type: string | null;
  payment_terms_note: string | null;
};

/**
 * The booking made from a quotation, when there is one. Deliberately thin: the
 * quotation page only needs to say whether the quote has been scheduled, when
 * for, and where to click — the booking's own page owns everything else.
 *
 * `ux_bookings_quotation` makes at most one of these exist per quote.
 */
export type QuotationBookingModel = {
  id: string;
  reference_no: string | null;
  status: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  /** `direct` = paid off-platform, invisible to Sinnapi. Only on the single-booking read. */
  payment_type?: 'direct' | 'escrow' | null;
  /** Set once escrow funded. Only on the single-booking read. */
  payment_settled_at?: string | null;
};

/**
 * One entry of a quotation's status trail. Written by a trigger on insert and
 * on every status change, so a quotation always has at least its `requested`
 * row. `from_status` is null on that first entry; `reason` carries the note the
 * acting party gave when they voided, declined or asked for a revision.
 */
export type QuotationStatusEventModel = {
  id: string;
  from_status: string | null;
  to_status: string;
  reason: string | null;
  occurred_at: string;
  /**
   * Who made the transition — `auth.uid()` at the moment the trigger fired.
   *
   * The only column that says whose words `reason` is, and the reason the
   * feedback callout can name an author instead of guessing one. Guessing is
   * not available: `voided` is written by `void_quotation`, which either side
   * may call, so the status alone would have us telling a client they had
   * cancelled a quote their vendor withdrew.
   */
  actor_id: string | null;
};

// ---------- Events ----------
export type MyEventModel = {
  id: string;
  title: string;
  /**
   * The managed occasion behind `event_type_id`, embedded via
   * `event_type:event_types(key,name)`. `name` is what a card renders; `key` is
   * the token the public site and vendor feed filter by.
   */
  event_type: { key: string; name: string } | null;
  event_date: string | null;
  location: string | null;
  status: string;
  source: string;
  /**
   * What the client said they expect to spend. Used to price the payment-terms
   * comparison on the event, since an event has no single agreed amount of its
   * own — the illustration is the client's own upper figure, and each booking
   * under it is priced on what that booking is actually worth.
   */
  budget_min: number | null;
  budget_max: number | null;
  currency: string | null;
  /**
   * Terms binding every booking made under this event. Null means each booking
   * chooses its own — which is the default, and stays the honest one for a
   * client who has not thought about it yet.
   */
  payment_type: string | null;
  payment_terms_note: string | null;
  /** The brief. Carried on the list so the edit drawer can open from a card. */
  description: string | null;
  /** The raw occasion id, so the edit form can seed its select. */
  event_type_id: string | null;
  /** Cover photo in `public-media`, or null for the tinted fallback band. */
  cover_image_url: string | null;
  created_at: string;
};

/**
 * One event as its own page reads it. Now the same projection as the list:
 * the list carries `description` because a card's Edit action needs it.
 */
export type MyEventDetailModel = MyEventModel;

/**
 * The budget rollup for one event, from `event_budget_summary` — or, for the
 * grid, from `list_my_event_budgets`, which returns the same figures for every
 * event at once so the collection is one request rather than one per card.
 *
 * Every amount is already restated in `currency` by the database, so nothing
 * here needs converting. `unconverted_count` is how many commitments could NOT
 * be restated because the pair has no exchange rate: those are excluded from
 * the totals, and saying so is the difference between a figure that is
 * incomplete and one that is wrong.
 *
 * `state` is computed server-side on purpose. The same ladder decides the
 * colour of this meter and whether the RPC refuses the client's next booking,
 * and those two must never disagree — see `budgetStateColor` in @sinnapi/ui.
 */
export type EventBudgetModel = {
  currency: string;
  /** Null when the client has never stated a budget. */
  budget_amount: number | null;
  allocated_amount: number;
  committed_amount: number;
  pending_amount: number;
  spoken_for: number;
  remaining_amount: number | null;
  usage_percent: number | null;
  unconverted_count: number;
  warn_threshold: number | null;
  state: 'unset' | 'healthy' | 'warning' | 'exceeded';
};

/** `list_my_event_budgets` — `EventBudgetModel` keyed by the event it is for. */
export type MyEventBudgetModel = EventBudgetModel & {
  event_id: string;
  requirement_count: number;
  open_requirement_count: number;
  vendor_count: number;
};

/** `event_budget_summary`, which adds the two figures only the event page shows. */
export type EventBudgetSummaryModel = EventBudgetModel & {
  event_id: string;
  budget_min: number | null;
  budget_max: number | null;
  /** Budget left over once every named line is subtracted. Negative if over-allocated. */
  unallocated_amount: number | null;
  committed_count: number;
  pending_count: number;
};

/**
 * One budget line on an event, from `event_requirement_summary`.
 *
 * TWO STATES, AND THEY ANSWER DIFFERENT QUESTIONS. `state` is about SOURCING —
 * have I found anyone for this yet. `allocation_state` is about MONEY — can I
 * still afford them. A line can perfectly well be `booked` and `exceeded`, or
 * `open` and `unset`, and collapsing them into one badge is how a client comes
 * to think a filled line is a problem.
 *
 * `allocation_state` is never enforced: the guard ignores per-line overspend on
 * purpose, because the allocation is the client's own sketch of how their
 * budget divides and only the event total is a commitment. It colours a meter
 * and nothing else.
 *
 * `allocated_amount` null is not zero — the client named something they need
 * without deciding what to spend on it, which is how planning usually starts.
 */
export type EventRequirementModel = {
  id: string;
  event_id: string;
  category_id: string;
  category_key: string;
  category_name: string;
  /** The client's own label. Null falls back to the category name. */
  title: string | null;
  brief: string | null;
  priority: 'must_have' | 'nice_to_have';
  allocated_amount: number | null;
  currency: string;
  committed_amount: number;
  pending_amount: number;
  spoken_for: number;
  remaining_amount: number | null;
  usage_percent: number | null;
  vendor_count: number;
  quote_count: number;
  booking_count: number;
  interest_count: number;
  sort_order: number;
  cancelled_at: string | null;
  state: 'open' | 'sourcing' | 'booked' | 'cancelled';
  allocation_state: 'unset' | 'healthy' | 'warning' | 'exceeded';
};

/**
 * One vendor engagement on an event, from `list_event_vendors`.
 *
 * ONE ROW IS ONE ENGAGEMENT, not one vendor. A vendor may quote for two lines
 * of the same event, and each is its own row with its own price — collapsing
 * them would make the client choose between two figures they were never offered
 * as alternatives. `engagement_key` is what React keys on; `vendor_id` is not
 * unique in this list.
 *
 * `amount_in_event_currency` is the quote restated in the budget's currency,
 * through the same `fx_convert` the rollups use — so the figure compared here
 * is the figure the guard checks on accept. Null when the pair has no rate,
 * which the card says rather than showing a number that does not exist.
 */
export type EventVendorModel = {
  engagement_key: string;
  vendor_id: string;
  business_name: string;
  slug: string | null;
  primary_image_url: string | null;
  base_city: string | null;
  avg_rating: number | null;
  review_count: number | null;
  is_featured: boolean;
  category_name: string | null;

  requirement_id: string | null;
  requirement_title: string | null;

  interest_status: 'invited' | 'interested' | 'shortlisted' | 'declined' | 'withdrawn' | null;
  interest_message: string | null;
  interest_at: string | null;

  quotation_id: string | null;
  quotation_reference: string | null;
  quotation_status: string | null;
  quotation_total: number | null;
  quotation_currency: string | null;
  quotation_valid_until: string | null;
  amount_in_event_currency: number | null;

  booking_id: string | null;
  booking_status: string | null;

  event_currency: string;
};

/**
 * One quotation as a comparison column, from `compare_event_quotations`.
 *
 * Carries more than the total on purpose. Two caterers at 8m are not the same
 * offer if one wants 50% up front and the other 10%, or if one expires on
 * Friday — and `bookings` inherits `advance_rate` and
 * `advance_release_days_before` straight off the accepted quote, so those are
 * terms the client agrees to at the moment they accept.
 *
 * `items` is the quote's line breakdown, arriving with the rest rather than as
 * a second request: a comparison whose columns land at different times is one
 * where the client compares whichever arrived first.
 */
export type QuoteComparisonModel = {
  quotation_id: string;
  reference_no: string;
  status: string;
  sent_at: string | null;

  vendor_id: string;
  business_name: string;
  slug: string | null;
  primary_image_url: string | null;
  avg_rating: number | null;
  review_count: number | null;
  is_featured: boolean;

  requirement_id: string | null;
  requirement_title: string | null;
  /** What the client set aside for that line, for the over/under row. */
  allocated_amount: number | null;

  currency: string;
  subtotal: number;
  discount_rate: number | null;
  discount_total: number;
  tax_rate: number | null;
  tax_inclusive: boolean;
  tax_total: number;
  total: number;
  total_in_event_currency: number | null;
  event_currency: string;

  valid_until: string | null;
  is_expired: boolean;

  advance_rate: number | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;

  item_count: number;
  items: { description: string; quantity: number; unit_price: number; line_total: number }[];
};

/**
 * A vendor who could fill a budget line, from `recommend_vendors_for_event`.
 *
 * The three booleans are returned on EVERY row, not only on rows that pass —
 * the filters are the client's to turn on, and a vendor who is busy on the date
 * is shown saying so rather than silently buried. That is the whole reason
 * availability, budget fit and region are filters rather than terms blended
 * into `score`: a client who cannot see why their preferred vendor ranks eighth
 * stops trusting the panel.
 *
 * `from_amount` null means we do not know what they charge — not that they are
 * expensive — which is why such a vendor passes the budget filter rather than
 * failing it.
 */
export type VendorRecommendationModel = {
  vendor_id: string;
  business_name: string;
  slug: string | null;
  primary_image_url: string | null;
  base_city: string | null;
  biography: string | null;
  avg_rating: number | null;
  review_count: number | null;
  is_featured: boolean;
  category_name: string | null;

  from_amount: number | null;
  from_currency: string | null;
  from_amount_in_event_currency: number | null;

  is_available: boolean;
  covers_region: boolean;
  fits_budget: boolean;

  score: number;
};

/**
 * The answer to "would committing this take me over?", from
 * `event_budget_check`.
 *
 * `would_exceed` is the one the RPC acts on, and it is deliberately narrower
 * than "projected is over budget": it also requires `increases_exposure`, so
 * the second leg of a deal already agreed is never refused twice. `over_by` is
 * the true overage for display and can be non-zero while `would_exceed` is
 * false — that is the case where the client is already over and this particular
 * act adds nothing.
 */
export type BudgetCheckModel = {
  currency: string;
  budget_amount: number | null;
  committed_amount: number;
  pending_amount: number;
  spoken_for: number;
  baseline_spoken_for: number;
  incoming_amount: number | null;
  projected: number;
  increases_exposure: boolean;
  remaining_before: number | null;
  over_by: number;
  would_exceed: boolean;
  would_warn: boolean;
  allocation_amount: number | null;
  allocation_over_by: number;
  would_exceed_allocation: boolean;
  convertible: boolean;
  enforced: boolean;
};

/** A service category a budget line can be filed under. */
export type ServiceCategoryOption = { id: string; key: string; name: string };

/**
 * One selectable occasion, from `event_types`. Only active types are ever
 * offered to a client — a retired occasion is one nobody should be able to file
 * a new event under.
 */
export type EventTypeOption = { id: string; name: string };

// ---------- Escrow / Payments ----------
/** The booking side of an escrow row: its code, status and event day. */
export type EscrowBookingRefModel = {
  reference_no: string | null;
  status: string | null;
  event_date: string | null;
};

/**
 * One escrow on the client's Escrow page.
 *
 * `gross_amount` is what the client paid; `agreed_amount` is what the vendor
 * receives, and the gap is `commission_amount` + `psp_fee_amount` (the
 * database checks the identity). `advance_released_at` / `balance_released_at`
 * say which tranche has actually left Sinnapi, which is how the page tells
 * "held" money from "released" money without guessing from the status.
 */
export type EscrowModel = {
  id: string;
  status: string;
  created_at: string;
  gross_amount: number | null;
  net_payout_amount: number | null;
  agreed_amount: number | null;
  commission_amount: number | null;
  psp_fee_amount: number | null;
  advance_amount: number | null;
  balance_amount: number | null;
  advance_release_due_at: string | null;
  advance_released_at: string | null;
  balance_released_at: string | null;
  auto_release_due_at: string | null;
  timers_frozen_at: string | null;
  client_confirmed_at: string | null;
  failure_reason: string | null;
  currency: string | null;
  booking_id: string | null;
  vendor_id: string | null;
  bookings: EscrowBookingRefModel | EscrowBookingRefModel[] | null;
  vendors: VendorNameRefModel | VendorNameRefModel[] | null;
};

/** A refund to the client, for the Escrow page's "Refunded to you" figure. */
export type EscrowRefundModel = {
  amount: number | null;
  currency: string | null;
  status: string;
};

/**
 * The full escrow record behind a booking.
 *
 * Commission and the processing fee are charged on top of the agreed amount,
 * so `gross_amount` (what the client paid) is deliberately larger than
 * `agreed_amount` (what the vendor receives). The two tranches always sum back
 * to the agreed amount.
 */
export type EscrowDetailModel = {
  id: string;
  status: string;
  currency: string | null;
  agreed_amount: number | null;
  commission_rate: number | null;
  commission_amount: number | null;
  psp_fee_rate: number | null;
  psp_fee_amount: number | null;
  gross_amount: number | null;
  advance_rate: number | null;
  advance_amount: number | null;
  balance_amount: number | null;
  advance_release_due_at: string | null;
  advance_released_at: string | null;
  balance_released_at: string | null;
  auto_release_due_at: string | null;
  client_confirmed_at: string | null;
  released_at: string | null;
  timers_frozen_at: string | null;
  failure_reason: string | null;
  attempt_no: number | null;
  booking_id: string | null;
  created_at: string;
};

/**
 * The vendor's post-event request to be paid the money still held, and the
 * three-party agreement on what is actually paid.
 *
 * The client's own consent lives on this row (`client_consent_at`) beside the
 * figure it was given for — a consent stored apart from the amount it was
 * given for is consent to nothing in particular, which is the same reason
 * `advance_terms_accepted_at` sits next to the rate it accepted.
 */
export type SettlementRequestModel = {
  id: string;
  booking_id: string;
  escrow_id: string;
  status: string;
  currency: string | null;
  requested_amount: number | null;
  approved_amount: number | null;
  decision: string | null;
  decision_reason: string | null;
  decided_automatically: boolean | null;
  vendor_note: string | null;
  admin_note: string | null;
  vendor_response: string | null;
  vendor_response_note: string | null;
  client_due_at: string | null;
  vendor_due_at: string | null;
  admin_due_at: string | null;
  client_consent_at: string | null;
  vendor_consent_at: string | null;
  released_at: string | null;
  last_nudge_at: string | null;
  nudge_count: number | null;
  requested_at: string;
};

/** One entry of a settlement's append-only trail, oldest first. */
export type SettlementEventModel = {
  id: string;
  kind: string;
  actor_role: string;
  amount: number | null;
  note: string | null;
  created_at: string;
};

/**
 * A priced-but-not-yet-charged escrow quote. Returned by the `escrow_price_booking`
 * RPC so the checkout preview and the actual charge come from one calculation.
 */
export type EscrowQuoteModel = {
  agreed_amount: number;
  commission_rate: number;
  commission_amount: number;
  psp_fee_rate: number;
  psp_fee_amount: number;
  gross_amount: number;
  advance_rate: number;
  advance_amount: number;
  balance_amount: number;
  currency: string;
  advance_release_days_before: number;
  advance_release_due_at: string;
  /**
   * The highest advance the client may choose: what the vendor proposed,
   * capped by the platform maximum. Priced alongside the quote so the picker
   * never has to read `platform_settings` to know its own bounds.
   */
  advance_rate_limit: number;
};

/** One step of an escrow's append-only history, as the client sees it. */
export type EscrowEventModel = {
  id: string;
  event_type: string;
  amount: number | null;
  metadata: Record<string, unknown> | null;
  occurred_at: string;
};

/** A tranche paid out to the vendor. Settlement is manual and evidenced. */
export type EscrowPayoutModel = {
  id: string;
  kind: string;
  status: string;
  amount: number | null;
  currency: string | null;
  settlement_method: string | null;
  settlement_reference: string | null;
  settled_at: string | null;
  created_at: string;
};

/** The advance schedule agreed on the quotation and carried to the booking. */
export type AdvanceTermsModel = {
  advance_rate: number | null;
  advance_release_days_before: number | null;
  advance_terms_note: string | null;
  advance_terms_accepted_at: string | null;
};

export type PaymentModel = {
  id: string;
  purpose: string;
  amount: number | null;
  currency: string | null;
  status: string;
  provider: string | null;
  provider_method: string | null;
  paid_at: string | null;
  created_at: string;
  /** The PSP's own id for this checkout (Pesapal's OrderTrackingId, PayPal's order id). */
  provider_ref: string | null;
};

/**
 * One row of the Payments page: the payment plus who it was for.
 *
 * The vendor comes through the payment's booking, which the payer can always
 * read (it is their own). Null for a payment with no booking, or a booking
 * that is no longer readable.
 */
export type PaymentListModel = PaymentModel & {
  booking_id: string | null;
  failure_reason: string | null;
  bookings: {
    reference_no: string | null;
    vendors: { business_name: string } | null;
  } | null;
};

/** The payer's whole history in three columns: feeds the summary and the tab counts. */
export type PaymentTallyModel = Pick<PaymentModel, 'status' | 'amount' | 'currency'>;

/**
 * One payment as the return page reads it after the PSP hands the browser
 * back. Everything here is read through RLS as the payer; the query string
 * the PSP appended is used only to find the row, never to describe it.
 */
export type PaymentReturnModel = PaymentModel & {
  booking_id: string | null;
  escrow_id: string | null;
  /** Set for purpose = subscription; those rows belong to a vendor owner. */
  subscription_id: string | null;
  /** The PSP's own id for this checkout — Pesapal's OrderTrackingId. */
  provider_ref: string | null;
  failure_reason: string | null;
};

// ---------- Messaging ----------
/**
 * One row of `get_my_conversations()` (migration 0815f).
 *
 * The counterparty is resolved server-side because `profiles_self_read` stops
 * a client from reading the profile of the person behind a vendor account —
 * so an embedded `conversation_participants(profiles(...))` returns nothing.
 * The old select worked around it with `vendors(business_name)`, which covered
 * `client_vendor` threads only and rendered support threads as the literal
 * string "Client Admin".
 *
 * `last_message_preview` / `last_message_sender_id` are denormalised onto
 * `conversations` by trigger (0815a); before that `last_message_at` was never
 * written at all, so the inbox's own sort was inert.
 */
export type ConversationModel = {
  id: string;
  type: string;
  subject: string | null;
  status: string;
  vendor_id: string | null;
  created_at: string | null;
  last_message_at: string | null;
  last_message_preview: string | null;
  last_message_sender_id: string | null;
  counterparty_id: string | null;
  counterparty_name: string | null;
  counterparty_avatar_url: string | null;
  unread_count: number;
  last_read_at: string | null;
  is_muted: boolean;
  is_observer: boolean;
};

/** A vendor the client has a booking or quotation with — the "message a vendor" list. */
export type EngagedVendorModel = {
  id: string;
  business_name: string;
  profile_image_url: string | null;
  slug: string | null;
};

export type MessageAttachmentModel = {
  id: string;
  storage_path: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  scan_status: string;
};

export type MessageModel = {
  id: string;
  sender_id: string | null;
  body: string | null;
  created_at: string;
  edited_at: string | null;
  is_system: boolean;
  moderation_status: string | null;
  message_attachments: MessageAttachmentModel[] | null;
};

/** One row of `get_conversation_unread()`. */
export type ConversationUnreadModel = {
  conversation_id: string;
  unread_count: number;
  last_read_at: string | null;
  is_muted: boolean;
};

// ---------- Notifications / Profile ----------
// Review shapes are owned by the reviews kit (`@sinnapi/ui/reviews`) rather
// than re-declared here: all three of them come from RPCs whose columns the
// kit's components consume directly, so a second copy of the shape in each
// portal is a second thing to keep in step with the migration.

export type NotificationModel = {
  id: string;
  trigger_key: string;
  title: string | null;
  body: string | null;
  /**
   * Producer-supplied references — the ids the notification is *about*, which
   * is what lets a row link through to its booking, quote or conversation.
   *
   * Deliberately untyped: three generations of writer fill this column and none
   * agree on a shape. The outbox dispatcher's addressed path writes a reference
   * block (`{booking_id, conversation_id, …, url}`), its legacy path writes
   * `{aggregate, id}`, and the SQL RPCs write their own keys. Consumers must
   * probe — see `recordId()` in `@sinnapi/ui/notifications`.
   */
  data: Record<string, unknown> | null;
  /** `notification_channel` enum — 'in_app' | 'email' | 'whatsapp'. */
  channel: string;
  read_at: string | null;
  created_at: string;
};

/** One page of the notification feed, with the server-exact total beside it. */
export type NotificationPage = {
  rows: NotificationModel[];
  /** Visible total after client-side filtering. */
  total: number;
  /** Raw total used to keep server-range pagination advancing correctly. */
  sourceTotal: number;
};

export type ProfileModel = {
  id: string;
  /**
   * The identifier shown to the user, e.g. `SC48213MQH`.
   *
   * Not `id`. That column is `auth.users.id` / an internal join key and was
   * never meant to be read aloud, retyped or quoted in a support ticket;
   * `public_id` is (migration 20260829000001).
   */
  public_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  /** `phone` in E.164, or null when missing / no country code. Generated; read-only. */
  phone_e164: string | null;
  /** When WhatsApp updates were turned off (profile switch or a STOP reply). Null = on. */
  whatsapp_opt_out_at: string | null;
  avatar_url: string | null;
  locale: string | null;
  preferred_currency: string | null;
  mfa_enabled: boolean;
  /** Account creation timestamp — the "member since" fact on the profile page. */
  created_at: string | null;
};

/**
 * One live offer a vendor is running, from `vendor_offers`.
 *
 * The row shape the RPC returns, not the `discounts` table: the campaign is
 * already folded in and the code is already redacted for a caller who is not
 * signed in. A client portal reader always is, so `code` is present here — the
 * field stays nullable because the same RPC serves the marketing site.
 */
export type VendorOfferModel = {
  discount_id: string;
  promotion_id: string | null;
  promotion_title: string | null;
  banner_url: string | null;
  title: string;
  description: string | null;
  terms: string | null;
  code: string | null;
  is_automatic: boolean | null;
  type: string;
  value: number;
  currency: string | null;
  max_discount_amount: number | null;
  min_amount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  /** Null when uncapped. Never zero — an exhausted offer is not returned. */
  remaining_uses: number | null;
  /** The published packages this offer covers. Empty = the whole catalogue. */
  package_ids: string[] | null;
  package_names: string[] | null;
};

/** One card of the offers directory, from `search_public_offers`. */
export type PublicOfferModel = VendorOfferModel & {
  vendor_id: string;
  vendor_name: string;
  vendor_slug: string;
  vendor_image_url: string | null;
  vendor_rating: number | null;
  vendor_review_count: number | null;
  category_id: string | null;
  category_name: string | null;
  promotion_public_id: string | null;
  /** Placed at the top of the directory by an operator. */
  is_featured: boolean | null;
  package_count: number | null;
  /** The cheapest tier this offer touches, before the offer is applied. */
  from_price: number | null;
  /** The vendor's business logo (`vendors.primary_image_url`). */
  vendor_logo_url?: string | null;
  /** The vendor's work photo for the card cover (`_vendor_cover_url`). */
  vendor_cover_url?: string | null;
  vendor_city?: string | null;
  /** Repeated on every row — the RPC counts and pages in one scan. */
  total_count: number | null;
};

/** Orderings `search_public_offers` recognises; anything else is 'recommended'. */
export type OfferSortKey = 'recommended' | 'ending' | 'saving' | 'newest' | 'rating';

/**
 * The offer a quotation was priced with, from `quotation_offer`.
 *
 * `status` is the redemption's, not the offer's: `reserved` while the client
 * has not answered, `redeemed` once they accept. That distinction is what lets
 * a quote say "you will save" before acceptance and "you saved" after.
 */
export type QuotationOfferModel = {
  discount_id: string;
  title: string;
  description: string | null;
  terms: string | null;
  code: string | null;
  type: string;
  value: number;
  /** What it actually took off this quote. */
  amount: number;
  promotion_title: string | null;
  status: string;
  /**
   * The days an event must fall on to qualify for this offer.
   *
   * The browser's only way to know the window: `discounts_read` admits a live
   * discount only, and by the time a client is scheduling their booking the
   * campaign has often ended — while the trigger on `bookings.event_date` still
   * enforces it. Without these the booking calendar could offer a date the
   * database is going to refuse.
   */
  starts_on: string | null;
  ends_on: string | null;
};

// ---------- Dashboard (`client_dashboard_overview`) ----------
// Money is per currency everywhere on the dashboard: never summed across
// currencies, never converted (user's decision, 2026-12-20).

/** One currency's share of a money figure. */
export type CurrencyAmount = { currency: string; amount: number };

export type DashboardPaidRow = CurrencyAmount & { previous: number };

export type DashboardKpisModel = {
  paid: DashboardPaidRow[];
  /** Currencies paid in during the previous window only — now at zero. */
  paid_previous_only: Array<{ currency: string; previous: number }>;
  in_escrow: CurrencyAmount[];
  escrow_count: number;
  upcoming_count: number;
  next_booking_date: string | null;
  /** Confirmed + in-progress upcoming bookings; requests are not promises. */
  committed: CurrencyAmount[];
  quotes_to_review: number;
  quotes_awaiting_vendor: number;
};

export type DashboardAttentionModel = {
  payments_due: {
    count: number;
    overdue: number;
    next_due_at: string | null;
    booking_id: string | null;
  };
  quotes_to_review: { count: number; quotation_id: string | null };
  wrap_up: { count: number; booking_id: string | null };
  reviews_to_leave: { count: number };
};

export type DashboardTrendSeries = {
  currency: string;
  points: Array<{ bucket: string; amount: number }>;
};

export type DashboardCategoryRow = { currency: string; category: string; amount: number };

export type DashboardUpcomingBooking = {
  id: string;
  reference_no: string;
  status: string;
  event_date: string;
  start_time: string | null;
  amount: number;
  currency: string;
  vendor_name: string;
  vendor_slug: string | null;
  vendor_image_url: string | null;
  category: string | null;
  event_id: string | null;
  event_title: string | null;
};

export type DashboardNextEvent = {
  id: string;
  title: string;
  event_date: string;
  location: string | null;
  event_type: string | null;
  booked_count: number;
  requested_count: number;
};

/** `list_my_event_budgets` figures for one coming event, plus its title/date. */
export type DashboardEventBudget = Omit<
  MyEventBudgetModel,
  'allocated_amount' | 'requirement_count'
> & {
  title: string;
  event_date: string | null;
};

export type ClientDashboardOverviewModel = {
  generated_at: string;
  /** Today in Africa/Kampala — the floor "upcoming" is measured from. */
  today: string;
  kpis: DashboardKpisModel;
  attention: DashboardAttentionModel;
  spend_trend: DashboardTrendSeries[];
  spend_by_category: DashboardCategoryRow[];
  upcoming: DashboardUpcomingBooking[];
  next_event: DashboardNextEvent | null;
  event_budgets: DashboardEventBudget[];
};
