import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import type { SortModel } from '@sinnapi/ui';
import type { PackageOfferRow } from '@sinnapi/ui/offers';
import { supabase } from '@/lib/supabase';
import {
  applyFilters,
  paginate,
  BOOKING_PAYMENT_WINDOW_COLUMNS,
  PACKAGE_ADMIN_COLUMNS,
  rpcErrorMessage,
  type PageParams,
  type Paged,
} from '@sinnapi/ui';
import {
  INTAKE_STATUSES,
  VENDOR_STATUSES,
  VENDOR_ACCOUNT_STATUSES,
  EVENT_STATUSES,
  SUBSCRIPTION_STATUSES,
  PAYMENT_STATUSES,
  type PaymentStatus,
  type IntakeStatus,
  type VendorAdminStatus,
  type EventStatus,
  type SubscriptionStatus,
  type ProfileStatus,
  type VendorAccountStatus,
} from '@/lib/status';
import type {
  BlockedAccountModel,
  ProfileModel,
  IntakeListModel,
  IntakeDetailModel,
  VendorAdminModel,
  VendorAccountModel,
  VendorDetailModel,
  VendorKpis,
  VendorPaymentModel,
  ReviewModel,
  UserModel,
  ClientKpis,
  EngagedVendor,
  RoleModel,
  PermissionModel,
  EscrowModel,
  PayoutModel,
  ReconciliationExceptionModel,
  RefundModel,
  DisputeModel,
  PaymentAdminModel,
  PaymentAdminDetailModel,
  LedgerEntryModel,
  SubscriptionAdminModel,
  SubscriptionAdminDetailModel,
  PlanModel,
  PlanDetailModel,
  PlanKpis,
  ServiceCategoryModel,
  ServiceCategoryOption,
  ServiceRegionModel,
  BookingModel,
  BookingPaymentEventModel,
  UnpaidBookingCounts,
  UnpaidBookingModel,
  AdminOfferModel,
  BookingAdminModel,
  BookingActivityModel,
  SettlementRequestModel,
  SettlementEventModel,
  QuotationModel,
  AdminQuotationDetailModel,
  QuotationStatusEventModel,
  EventModel,
  EventDetailModel,
  EventTypeModel,
  EventTypeOption,
  ReviewReportModel,
  MessageFlagModel,
  NotificationTemplateModel,
  SettingModel,
  AuditLogModel,
  PaymentTraceRow,
  RetentionPolicyModel,
  ErasureRequestModel,
  ConversationModel,
  MessageModel,
  NotificationModel,
  EventInterestModel,
  EventQuotationModel,
  EventEngagementKpis,
  QuotationDocument,
  NewsletterAudience,
  NewsletterAudienceRow,
  NewsletterAudienceCounts,
  NewsletterCampaignModel,
  NewsletterCampaignDetail,
  NewsletterStats,
  NewsletterContact,
  ContactListModel,
  ContactListContactModel,
  ContactListSaveResult,
  MarketingSubscriptionModel,
  EmailSuppressionModel,
  PackageModel,
} from '@/lib/types';
import type { PublicIdLookupModel } from '@/lib/publicIdLookup';

// Reads are RLS-gated by the admin's permissions (UI also hides via RBAC).
// A head+count query resolves to a result carrying only `count`.
const count = (q: PromiseLike<{ count: number | null }>): Promise<number> =>
  Promise.resolve(q).then((r) => r.count ?? 0);

// Shared react-query options for a server-paginated list: the page params are
// part of the key (so each page/sort caches independently) and the previous
// page stays visible while the next one loads.
function pagedOptions<Row>(key: string, params: PageParams, fetcher: () => Promise<Paged<Row>>) {
  return {
    // `filters` is part of the key so changing a filter refetches rather than
    // serving another filter's cached page. React Query hashes it stably, and
    // it stays `undefined` for lists that don't filter — leaving their keys
    // (and caches) unchanged.
    queryKey: [key, params.page, params.pageSize, params.sort, params.filters] as const,
    queryFn: fetcher,
    placeholderData: keepPreviousData,
  };
}

// Everything the shell (name + avatar) and the self-service Profile page (name
// parts, phone, account facts) need, so both share one `['profile']` cache entry
// — saving the page therefore refreshes the AppBar avatar in the same tick.
const MY_PROFILE_SELECT =
  'id,public_id,full_name,first_name,middle_name,last_name,email,phone,phone_e164,whatsapp_opt_out_at,avatar_url,status,created_at,last_login_at';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from('profiles')
        .select(MY_PROFILE_SELECT)
        .eq('id', user.id)
        .maybeSingle();
      return (data as ProfileModel) ?? null;
    },
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['unread'],
    queryFn: async () =>
      count(
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .is('read_at', null),
      ),
  });
}

// The dashboard's own read lives in `pages/dashboard/data` — it goes through the
// `admin_dashboard_overview` RPC, which aggregates these counts server-side
// alongside the trends and SLA ages the page now shows.

// Everything the paginated Applications query needs: a page + sort + the
// free-text search and status tab. `status` is `undefined` on the "All" tab.
export type IntakeAdminParams = {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** Debounced term matched against business name, owner name/email and city. */
  search?: string;
  status?: string;
};

// The admin "Applications" queue reads the public intake table (anonymous
// submissions from the web-public "Become a vendor" form). Approved intakes are
// promoted into `vendor_applications` by the promote-intake Edge Function. The
// `search_intake_admin` RPC does search + status filter + sort + paginate +
// count server-side, returning each row with a window `total_count`.
export function useApplications(params: IntakeAdminParams) {
  return useQuery({
    queryKey: ['intake', params] as const,
    queryFn: async (): Promise<Paged<IntakeListModel>> => {
      const { data, error } = await supabase.rpc('search_intake_admin', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (IntakeListModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per intake status, plus `all` — drives the review queue's tabs. */
export type IntakeCounts = Record<IntakeStatus | 'all', number>;

/**
 * Per-status counts for the queue tabs. The RPC honours the active search but
 * NOT status, so each badge reflects what its tab would show once selected.
 * Shares the `intake` key prefix, so the detail page's existing invalidation
 * refreshes these badges after a triage decision.
 */
export function useApplicationCounts(search?: string) {
  return useQuery({
    queryKey: ['intake', 'counts', search] as const,
    queryFn: async (): Promise<IntakeCounts> => {
      const { data, error } = await supabase.rpc('count_intake_admin_by_status', {
        p_search: search ?? null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: IntakeStatus; count: number | string }[];
      const base = INTAKE_STATUSES.reduce(
        (acc, status) => ({ ...acc, [status]: 0 }),
        {} as IntakeCounts,
      );
      return byStatus.reduce(
        (acc, { status, count }) => {
          const n = Number(count);
          acc[status] = n;
          acc.all += n;
          return acc;
        },
        { ...base, all: 0 },
      );
    },
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: ['intake', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('vendor_application_intake')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      return (data as IntakeDetailModel) ?? null;
    },
  });
}

// Non-status filters for the admin Vendors list. Every field is optional; an
// omitted field means "no constraint on that dimension". `status` is tracked
// separately (see `VendorAdminParams`) because the status tabs and their count
// badges consume it differently from the free-text/attribute filters.
export type VendorAdminFilters = {
  /** Debounced free-text term matched against business name + city. */
  search?: string;
  /** `vendor_visibility` value, or `undefined` for any. */
  visibility?: string;
  /** Lower bound on `avg_rating`, or `undefined` for any. */
  minRating?: number;
  /** `true` to show only featured vendors; `undefined` for any. */
  featured?: boolean;
};

/** Everything the paginated Vendors query needs: a page + sort + all filters. */
export type VendorAdminParams = VendorAdminFilters & {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** `vendor_status` value, or `undefined` for the "All" tab. */
  status?: string;
};

// Deleting a vendor is a soft delete — a database trigger stamps `deleted_at`
// and cancels the physical delete. The `search_vendors_admin` RPC already
// excludes tombstoned rows and does search + filter + sort + paginate + count
// server-side, returning each row with a window `total_count`, so the whole
// list is one round trip regardless of which controls are active.
export function useVendorsAdmin(params: VendorAdminParams) {
  return useQuery({
    queryKey: ['admin-vendors', params] as const,
    queryFn: async (): Promise<Paged<VendorAdminModel>> => {
      const { data, error } = await supabase.rpc('search_vendors_admin', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_visibility: params.visibility ?? null,
        p_min_rating: params.minRating ?? null,
        p_featured: params.featured ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (VendorAdminModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per vendor status, plus `all` — drives the Vendors list' tabs. */
export type VendorAdminCounts = Record<VendorAdminStatus | 'all', number>;

/**
 * Per-status counts for the tab badges. The RPC honours every filter EXCEPT
 * status, so each badge reflects what that tab would show once selected. Shares
 * the `admin-vendors` key prefix so a status/edit/delete mutation's existing
 * invalidation refreshes the badges alongside the list.
 */
export function useVendorAdminStatusCounts(filters: VendorAdminFilters) {
  return useQuery({
    queryKey: ['admin-vendors', 'counts', filters] as const,
    queryFn: async (): Promise<VendorAdminCounts> => {
      const { data, error } = await supabase.rpc('count_vendors_admin_by_status', {
        p_search: filters.search ?? null,
        p_visibility: filters.visibility ?? null,
        p_min_rating: filters.minRating ?? null,
        p_featured: filters.featured ?? null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: VendorAdminStatus; count: number | string }[];
      const base = VENDOR_STATUSES.reduce(
        (acc, status) => ({ ...acc, [status]: 0 }),
        {} as VendorAdminCounts,
      );
      return byStatus.reduce(
        (acc, { status, count }) => {
          const n = Number(count);
          acc[status] = n;
          acc.all += n;
          return acc;
        },
        { ...base, all: 0 },
      );
    },
  });
}

// --- single vendor + related collections (detail page) ----------------------

export function useVendor(id: string) {
  return useQuery({
    queryKey: ['vendor', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select(
          'id,business_name,slug,biography,base_city,website,years_in_operation,pricing_model,' +
            'starting_price,starting_price_currency,profile_image_url,primary_image_url,status,' +
            'visibility,is_featured,avg_rating,review_count,trial_ends_at,created_at,' +
            'owner:profiles!owner_id(full_name,email,phone),category:service_categories!primary_category_id(name)',
        )
        .eq('id', id)
        .is('deleted_at', null)
        .single();
      if (error) throw error;
      return data as unknown as VendorDetailModel;
    },
  });
}

// Headline counts for the KPI cards. Payments have no direct vendor_id — they
// join through the booking, so we count via an inner-joined booking filter.
export function useVendorKpis(id: string) {
  return useQuery({
    queryKey: ['vendor-kpis', id],
    enabled: !!id,
    queryFn: async (): Promise<VendorKpis> => {
      const [bookings, quotations, payments, payouts] = await Promise.all([
        count(
          supabase
            .from('bookings')
            .select('id', { count: 'exact', head: true })
            .eq('vendor_id', id),
        ),
        count(
          supabase
            .from('quotations')
            .select('id', { count: 'exact', head: true })
            .eq('vendor_id', id),
        ),
        count(
          supabase
            .from('payments')
            .select('id,bookings!inner(vendor_id)', { count: 'exact', head: true })
            .eq('bookings.vendor_id', id),
        ),
        count(
          supabase.from('payouts').select('id', { count: 'exact', head: true }).eq('vendor_id', id),
        ),
      ]);
      return { bookings, quotations, payments, payouts };
    },
  });
}

export function useVendorBookings(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-bookings:${id}`, params, () =>
      paginate<BookingModel>(
        supabase
          .from('bookings')
          .select('id,reference_no,status,event_date,amount,currency', { count: 'exact' })
          .eq('vendor_id', id),
        params,
        { field: 'event_date', ascending: false },
      ),
    ),
  );
}

export function useVendorQuotations(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-quotations:${id}`, params, () =>
      paginate<QuotationModel>(
        supabase
          .from('quotations')
          .select('id,reference_no,status,total,currency,created_at', { count: 'exact' })
          .eq('vendor_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useVendorPayments(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-payments:${id}`, params, () =>
      paginate<VendorPaymentModel>(
        supabase
          .from('payments')
          .select(
            'id,purpose,amount,currency,status,provider,provider_method,created_at,bookings!inner(reference_no,vendor_id)',
            { count: 'exact' },
          )
          .eq('bookings.vendor_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useVendorPayouts(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-payouts:${id}`, params, () =>
      paginate<PayoutModel>(
        supabase
          .from('payouts')
          .select('id,amount,currency,status,requested_by,approved_by,created_at', {
            count: 'exact',
          })
          .eq('vendor_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useVendorEscrow(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-escrow:${id}`, params, () =>
      paginate<EscrowModel>(
        supabase
          .from('escrow_transactions')
          .select(
            'id,status,gross_amount,commission_amount,net_payout_amount,currency,client_confirmed_at,bookings(reference_no)',
            { count: 'exact' },
          )
          .eq('vendor_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useVendorReviews(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`vendor-reviews:${id}`, params, () =>
      paginate<ReviewModel>(
        supabase
          .from('reviews')
          .select('id,rating,title,body,status,created_at', { count: 'exact' })
          .eq('vendor_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

// A profile is Sinnapi *staff* iff it holds at least one is_admin role. Staff
// numbers are small, so resolving the id set in a separate query and filtering
// `profiles` with `.in()` is both correct — a join would fan out multi-role
// staff and inflate the exact count — and cheap. It also keeps the Users page
// scoped to staff, leaving clients/vendors to their own future pages.
async function staffProfileIds(): Promise<string[]> {
  const { data } = await supabase
    .from('user_roles')
    .select('profile_id, roles!inner(is_admin)')
    .eq('roles.is_admin', true);
  return [...new Set((data ?? []).map((r) => r.profile_id as string))];
}

// `profiles` has two FKs from `user_roles` (profile_id and granted_by), so the
// embed must name the one we want — the role assignment — or PostgREST throws
// PGRST201 (ambiguous relationship) and the whole query fails.
const USER_SELECT =
  'id,full_name,first_name,middle_name,last_name,email,phone,status,created_at,user_roles!user_roles_profile_id_fkey(roles(id,key,name,is_admin))';

// Case-insensitive "contains" across name + email, with the PostgREST logical
// operators a user might type stripped so a search term can't rewrite the query.
function userSearchClause(search: string): string {
  const s = `%${search.replace(/[%,()]/g, '')}%`;
  return `full_name.ilike.${s},email.ilike.${s}`;
}

// Staff list: soft-deleted rows are excluded, and status / free-text search
// arrive via `params.filters` so they're part of the react-query cache key.
export function useUsers(params: PageParams) {
  return useQuery(
    pagedOptions('users', params, async () => {
      const f = params.filters ?? {};
      const ids = await staffProfileIds();
      if (ids.length === 0) return { rows: [], total: 0 };
      let q = supabase
        .from('profiles')
        .select(USER_SELECT, { count: 'exact' })
        .is('deleted_at', null)
        .in('id', ids);
      if (f.status) q = q.eq('status', f.status);
      if (f.search) q = q.or(userSearchClause(f.search));
      return paginate<UserModel>(q, params, { field: 'created_at', ascending: false });
    }),
  );
}

export type UserStatusCounts = { all?: number } & Partial<Record<ProfileStatus, number>>;

// Per-status badges for the Users tabs. Mirrors the list's staff scope + search
// so the counts always match what the table can show.
export function useUserStatusCounts(search?: string) {
  return useQuery({
    queryKey: ['user-status-counts', search ?? null],
    queryFn: async (): Promise<UserStatusCounts> => {
      const ids = await staffProfileIds();
      if (ids.length === 0) return { all: 0, active: 0, suspended: 0, pending: 0 };
      const base = () => {
        let q = supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .is('deleted_at', null)
          .in('id', ids);
        if (search) q = q.or(userSearchClause(search));
        return q;
      };
      const [all, active, suspended, pending] = await Promise.all([
        count(base()),
        count(base().eq('status', 'active')),
        count(base().eq('status', 'suspended')),
        count(base().eq('status', 'pending')),
      ]);
      return { all, active, suspended, pending };
    },
  });
}

// ─── Clients ──────────────────────────────────────────────────────────────
// "Clients" are self-registered non-staff accounts: the client + event_planner
// roles. Same two-step id-scoping as staff (see staffProfileIds) keeps the count
// exact and leaves clients cleanly separated from staff/vendors.
async function clientProfileIds(): Promise<string[]> {
  const { data } = await supabase
    .from('user_roles')
    .select('profile_id, roles!inner(key)')
    .in('roles.key', ['client', 'event_planner']);
  return [...new Set((data ?? []).map((r) => r.profile_id as string))];
}

// Same two-FK disambiguation as USER_SELECT (see note there).
const CLIENT_SELECT =
  'id,full_name,first_name,middle_name,last_name,email,phone,status,created_at,user_roles!user_roles_profile_id_fkey(roles(id,key,name,is_admin))';

export function useClients(params: PageParams) {
  return useQuery(
    pagedOptions('clients', params, async () => {
      const f = params.filters ?? {};
      const ids = await clientProfileIds();
      if (ids.length === 0) return { rows: [], total: 0 };
      let q = supabase
        .from('profiles')
        .select(CLIENT_SELECT, { count: 'exact' })
        .is('deleted_at', null)
        .in('id', ids);
      if (f.status) q = q.eq('status', f.status);
      if (f.search) q = q.or(userSearchClause(f.search));
      return paginate<UserModel>(q, params, { field: 'created_at', ascending: false });
    }),
  );
}

export function useClientStatusCounts(search?: string) {
  return useQuery({
    queryKey: ['client-status-counts', search ?? null],
    queryFn: async (): Promise<UserStatusCounts> => {
      const ids = await clientProfileIds();
      if (ids.length === 0) return { all: 0, active: 0, suspended: 0, pending: 0 };
      const base = () => {
        let q = supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .is('deleted_at', null)
          .in('id', ids);
        if (search) q = q.or(userSearchClause(search));
        return q;
      };
      const [all, active, suspended, pending] = await Promise.all([
        count(base()),
        count(base().eq('status', 'active')),
        count(base().eq('status', 'suspended')),
        count(base().eq('status', 'pending')),
      ]);
      return { all, active, suspended, pending };
    },
  });
}

// ─── Vendor accounts ──────────────────────────────────────────────────────
// The People-section view of vendors: one row per OWNER ACCOUNT, not per
// listing (that is `useVendors`). Both reads go through SECURITY DEFINER RPCs
// rather than the two-step id-scoping the Clients list uses above — see the
// 0810b migration header for why role scoping belongs next to the data.

export type VendorAccountParams = {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** Debounced term matched against name, email, phone and business name. */
  search?: string;
  status?: string;
};

export function useVendorAccounts(params: VendorAccountParams) {
  return useQuery({
    queryKey: ['vendor-accounts', params] as const,
    queryFn: async (): Promise<Paged<VendorAccountModel>> => {
      const { data, error } = await supabase.rpc('search_vendor_accounts', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (VendorAccountModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per account status, plus `all` — drives the list's tabs. */
export type VendorAccountCounts = Record<VendorAccountStatus | 'all', number>;

/**
 * Per-status counts for the tabs. The RPC honours the active search but NOT
 * status, so each badge reflects what its tab would show once selected. Shares
 * the `vendor-accounts` key prefix so a lifecycle action's invalidation
 * refreshes the badges in the same tick as the table.
 */
export function useVendorAccountCounts(search?: string) {
  return useQuery({
    queryKey: ['vendor-accounts', 'counts', search ?? null] as const,
    queryFn: async (): Promise<VendorAccountCounts> => {
      const { data, error } = await supabase.rpc('count_vendor_accounts_by_status', {
        p_search: search ?? null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: VendorAccountStatus; count: number | string }[];
      const base = VENDOR_ACCOUNT_STATUSES.reduce((acc, status) => ({ ...acc, [status]: 0 }), {
        all: 0,
      } as VendorAccountCounts);
      return byStatus.reduce((acc, { status, count }) => {
        const n = Number(count);
        // A status the enum gains later would otherwise land as an unexpected
        // key; it still belongs in `all`, which is the only honest total.
        if (status in acc) acc[status] = n;
        acc.all += n;
        return acc;
      }, base);
    },
  });
}

export function useClient(id: string) {
  return useQuery({
    queryKey: ['client', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(CLIENT_SELECT)
        .eq('id', id)
        .is('deleted_at', null)
        .single();
      if (error) throw error;
      return data as unknown as UserModel;
    },
  });
}

export function useClientKpis(id: string) {
  return useQuery({
    queryKey: ['client-kpis', id],
    enabled: !!id,
    queryFn: async (): Promise<ClientKpis> => {
      const [bookings, events, quotations, bVendors, qVendors] = await Promise.all([
        count(
          supabase
            .from('bookings')
            .select('id', { count: 'exact', head: true })
            .eq('client_id', id),
        ),
        count(
          supabase
            .from('events')
            .select('id', { count: 'exact', head: true })
            .eq('posted_by', id)
            .is('deleted_at', null),
        ),
        count(
          supabase
            .from('quotations')
            .select('id', { count: 'exact', head: true })
            .eq('client_id', id),
        ),
        supabase.from('bookings').select('vendor_id').eq('client_id', id).is('deleted_at', null),
        supabase.from('quotations').select('vendor_id').eq('client_id', id),
      ]);
      const vendorIds = new Set<string>();
      for (const r of bVendors.data ?? []) vendorIds.add(r.vendor_id as string);
      for (const r of qVendors.data ?? []) vendorIds.add(r.vendor_id as string);
      return { bookings, events, quotations, vendors: vendorIds.size };
    },
  });
}

export function useClientBookings(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`client-bookings:${id}`, params, () =>
      paginate<BookingModel>(
        supabase
          .from('bookings')
          .select(
            'id,reference_no,status,event_date,amount,currency,vendors:vendor_id(business_name)',
            {
              count: 'exact',
            },
          )
          .eq('client_id', id)
          .is('deleted_at', null),
        params,
        { field: 'event_date', ascending: false },
      ),
    ),
  );
}

export function useClientQuotations(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`client-quotations:${id}`, params, () =>
      paginate<QuotationModel>(
        supabase
          .from('quotations')
          .select(
            'id,reference_no,status,total,currency,created_at,vendors:vendor_id(business_name)',
            {
              count: 'exact',
            },
          )
          .eq('client_id', id),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useClientEvents(id: string, params: PageParams) {
  return useQuery(
    pagedOptions(`client-events:${id}`, params, () =>
      paginate<EventModel>(
        supabase
          .from('events')
          .select('id,title,source,status,event_date,is_public,created_at', { count: 'exact' })
          .eq('posted_by', id)
          .is('deleted_at', null),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

// Distinct vendors the client has engaged, merged from bookings + quotations.
export function useClientVendors(id: string) {
  return useQuery({
    queryKey: ['client-vendors', id],
    enabled: !!id,
    queryFn: async (): Promise<EngagedVendor[]> => {
      const sel = 'vendor:vendor_id(id,business_name,profile_image_url,status)';
      const [b, q] = await Promise.all([
        supabase.from('bookings').select(sel).eq('client_id', id).is('deleted_at', null),
        supabase.from('quotations').select(sel).eq('client_id', id),
      ]);
      const byId = new Map<string, EngagedVendor>();
      for (const row of [...(b.data ?? []), ...(q.data ?? [])]) {
        const v = (row as { vendor: EngagedVendor | EngagedVendor[] | null }).vendor;
        const vendor = Array.isArray(v) ? v[0] : v;
        if (vendor?.id) byId.set(vendor.id, vendor);
      }
      return [...byId.values()];
    },
  });
}

// Resolve (find-or-create) the admin↔client conversation, then hand the id to the
// shared messaging queries. RLS blocks creating conversations from the browser,
// so this goes through a SECURITY DEFINER RPC (see 0023 migration).
export function useClientAdminConversation(clientId: string) {
  return useQuery({
    queryKey: ['client-admin-conversation', clientId],
    enabled: !!clientId,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.rpc('get_or_create_client_admin_conversation', {
        p_client_id: clientId,
      });
      if (error) throw error;
      return data as string;
    },
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const { data } = await supabase
        .from('roles')
        .select('id,key,name,is_admin,role_permissions(permission_id)')
        .order('name');
      return (data ?? []) as RoleModel[];
    },
  });
}

export function usePermissionsCatalog() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: async () => {
      const { data } = await supabase
        .from('permissions')
        .select('id,key,category,description')
        .order('category');
      return (data ?? []) as PermissionModel[];
    },
  });
}

export function useEscrowAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-escrow', params, () =>
      paginate<EscrowModel>(
        supabase
          .from('escrow_transactions')
          .select(
            'id,status,gross_amount,commission_amount,net_payout_amount,agreed_amount,psp_fee_amount,advance_amount,balance_amount,advance_release_due_at,advance_released_at,auto_release_due_at,timers_frozen_at,currency,client_confirmed_at,vendors(business_name),bookings(reference_no)',
            { count: 'exact' },
          ),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The payout queue, optionally narrowed by one search term.
 *
 * A term that is a whole uuid is the payout's id — what a reconciliation
 * exception quotes, and the reason the queue is searchable at all. Anything
 * else is matched against the settlement reference Finance recorded.
 */
export function usePayoutsAdmin(params: PageParams, search?: string) {
  // Folded into `filters` for the cache key only; `paginate` receives the
  // original params so the term never reaches `applyFilters` as an `eq`.
  const scoped: PageParams = {
    ...params,
    filters: { ...(params.filters ?? {}), q: search || undefined },
  };
  return useQuery(
    pagedOptions('admin-payouts', scoped, () => {
      let query = supabase
        .from('payouts')
        .select(
          'id,kind,escrow_id,amount,currency,status,settlement_method,settlement_reference,destination_label,proof_path,blocked_reason,notes,requested_by,recorded_by,recorded_at,approved_by,settled_at,created_at,vendors(business_name)',
          { count: 'exact' },
        );
      if (search) {
        query = UUID_RE.test(search)
          ? query.eq('id', search)
          : query.ilike('settlement_reference', `%${search}%`);
      }
      return paginate<PayoutModel>(query, params, { field: 'created_at', ascending: false });
    }),
  );
}

/**
 * The reconciliation exception queue: everything the nightly sweeps found that
 * did not agree, newest activity first.
 *
 * Open items are what Finance works; resolved ones stay for the audit trail.
 * Nothing here has been auto-corrected — the sweeps only ever file.
 */
export function useReconciliationExceptions(params: PageParams, openOnly = true) {
  // Folded into `filters` rather than into the key string: pagedOptions already
  // includes filters in the query key, so the two views cache separately while
  // the base key stays 'admin-reconciliation' — which is what invalidation
  // after a resolve matches on.
  const scoped: PageParams = {
    ...params,
    // PageFilters values are strings (they become PostgREST equality filters),
    // hence the string form rather than the boolean.
    filters: { ...(params.filters ?? {}), scope: openOnly ? 'open' : 'all' },
  };
  return useQuery(
    pagedOptions('admin-reconciliation', scoped, () => {
      const query = supabase
        .from('reconciliation_exceptions')
        .select(RECON_SELECT, { count: 'exact' });
      return paginate<ReconciliationExceptionModel>(
        openOnly ? query.in('status', ['open', 'investigating']) : query,
        // The original params: `openOnly` is a cache-key concern, not a
        // column filter, so it must not reach applyFilters.
        params,
        { field: 'last_seen_at', ascending: false },
      );
    }),
  );
}

// The escrow embed is what lets an escrow finding link to its booking page.
// It comes back null for a reader without `escrow.read`, and the link with it.
const RECON_SELECT =
  'id,kind,status,severity,detail,expected,actual,occurrences,escrow_id,payment_id,payout_id,first_seen_at,last_seen_at,escrow_transactions(booking_id)';

/**
 * One reconciliation exception by id, for a deep link into the queue
 * (`/reconciliation?item=<id>` from a payment page). The row may sit on any
 * page of the list, or on none of them once resolved, so it is read on its own
 * rather than looked for in the current page.
 */
export function useReconciliationException(id: string | undefined) {
  return useQuery({
    queryKey: ['admin-reconciliation', 'item', id] as const,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reconciliation_exceptions')
        .select(RECON_SELECT)
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as ReconciliationExceptionModel | null) ?? null;
    },
    enabled: !!id,
  });
}

export function useRefundsAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-refunds', params, () =>
      paginate<RefundModel>(
        supabase
          .from('refunds')
          .select('id,amount,currency,type,status,reason,requested_by,created_at', {
            count: 'exact',
          }),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

export function useDisputesAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-disputes', params, () =>
      paginate<DisputeModel>(
        supabase
          .from('disputes')
          .select('id,reason,status,sla_due_at,created_at,escrow_id,bookings(reference_no)', {
            count: 'exact',
          }),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

/**
 * The Payments list' non-status filters, shared by the list query and the tab
 * badges. `from`/`to` are ISO timestamps bounding `created_at`, already widened
 * to full-day bounds by the filter hook.
 */
export type PaymentAdminFilters = {
  search?: string;
  provider?: string;
  purpose?: string;
  from?: string;
  to?: string;
};

/** Everything the paginated Payments query needs: page + sort + all filters. */
export type PaymentAdminParams = PaymentAdminFilters & {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** `payment_status` value, or `undefined` for the "All" tab. */
  status?: string;
};

// One page of the admin Payments list. `search_payments_admin` does search
// (booking reference, payer name/email, provider reference, or the payment's
// own id) + filter + sort + paginate + count server-side, and joins the payer
// and booking that PostgREST could not expose to a `payments.read` holder.
export function usePaymentsAdmin(params: PaymentAdminParams) {
  return useQuery({
    queryKey: ['admin-payments', params] as const,
    queryFn: async (): Promise<Paged<PaymentAdminModel>> => {
      const { data, error } = await supabase.rpc('search_payments_admin', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_provider: params.provider ?? null,
        p_purpose: params.purpose ?? null,
        p_from: params.from ?? null,
        p_to: params.to ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (PaymentAdminModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per payment status, plus `all` — drives the list' tabs. */
export type PaymentAdminCounts = Record<PaymentStatus | 'all', number>;

/**
 * Per-status counts for the tab badges. The RPC honours every filter EXCEPT
 * status, so each badge reflects what that tab would show once selected.
 */
export function usePaymentAdminStatusCounts(filters: PaymentAdminFilters) {
  return useQuery({
    queryKey: ['admin-payments', 'counts', filters] as const,
    queryFn: async (): Promise<PaymentAdminCounts> => {
      const { data, error } = await supabase.rpc('count_payments_admin_by_status', {
        p_search: filters.search ?? null,
        p_provider: filters.provider ?? null,
        p_purpose: filters.purpose ?? null,
        p_from: filters.from ?? null,
        p_to: filters.to ?? null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: PaymentStatus; count: number | string }[];
      const base = PAYMENT_STATUSES.reduce(
        (acc, status) => ({ ...acc, [status]: 0 }),
        {} as PaymentAdminCounts,
      );
      return byStatus.reduce(
        (acc, { status, count }) => {
          const n = Number(count);
          acc[status] = n;
          acc.all += n;
          return acc;
        },
        { ...base, all: 0 },
      );
    },
  });
}

/**
 * One payment, whole, for the console's investigation page: the row, the
 * payer, what it funded, every provider delivery, every raw body kept, and
 * any reconciliation exception filed against it. `null` for an unknown id —
 * the page renders an empty state for that rather than an error.
 */
export function usePaymentAdmin(id: string) {
  return useQuery({
    queryKey: ['admin-payment', id] as const,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_payment_admin', { p_payment_id: id });
      if (error) throw error;
      return (data as PaymentAdminDetailModel | null) ?? null;
    },
    enabled: !!id,
  });
}

/**
 * One subscription as the console reads it: the row, its plan, the vendor
 * and owner, every payment made against it and its event stream. `null` for
 * an unknown id — the page renders an empty state for that rather than an
 * error.
 */
export function useSubscriptionAdmin(id: string) {
  return useQuery({
    queryKey: ['admin-subscription', id] as const,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_subscription_admin', {
        p_subscription_id: id,
      });
      if (error) throw error;
      return (data as SubscriptionAdminDetailModel | null) ?? null;
    },
    enabled: !!id,
  });
}

export function useLedger(params: PageParams) {
  return useQuery(
    pagedOptions('ledger', params, () =>
      paginate<LedgerEntryModel>(
        supabase
          .from('ledger_entries')
          .select('id,entry_group_id,account,direction,amount,currency,description,occurred_at', {
            count: 'exact',
          }),
        params,
        { field: 'occurred_at', ascending: false },
      ),
    ),
  );
}

// Non-status filters for the admin Subscriptions list. `status` is tracked
// separately (see `SubscriptionAdminParams`) because the status tabs and their
// count badges consume it differently from the free-text/attribute filters.
export type SubscriptionAdminFilters = {
  /** Debounced free-text term matched against the vendor's business name. */
  search?: string;
  /** `pricing_plans.id` to narrow by plan, or `undefined` for any plan. */
  planId?: string;
  /** `true` to show only subscriptions whose period ends within the window. */
  expiringSoon?: boolean;
  /**
   * `true` to show only subscriptions that expired without the vendor ever
   * being prompted to renew — the listing was not hidden and Finance was
   * asked to look (`hide_blocked_at`).
   */
  needsReview?: boolean;
};

/** Everything the paginated Subscriptions query needs: page + sort + filters. */
export type SubscriptionAdminParams = SubscriptionAdminFilters & {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** `subscription_status` value, or `undefined` for the "All" tab. */
  status?: string;
};

/** How soon a subscription must lapse to count as "expiring soon", in days. */
export const EXPIRING_SOON_DAYS = 30;

// One page of the admin Subscriptions list. Like `search_vendors_admin`, the
// `search_subscriptions_admin` RPC does search + filter + sort + paginate +
// count server-side (excluding soft-deleted rows) and returns each row with a
// window `total_count`, so the whole list is one round trip regardless of which
// controls are active. Plan filtering is `plan_id = p_plan_id`, so a plan-less
// subscription only ever shows under "any plan".
export function useSubscriptionsAdmin(params: SubscriptionAdminParams) {
  return useQuery({
    queryKey: ['admin-subscriptions', params] as const,
    queryFn: async (): Promise<Paged<SubscriptionAdminModel>> => {
      const { data, error } = await supabase.rpc('search_subscriptions_admin', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_plan_id: params.planId ?? null,
        p_expiring_days: params.expiringSoon ? EXPIRING_SOON_DAYS : null,
        p_needs_review: params.needsReview ? true : null,
        p_sort_field: params.sort?.field ?? 'current_period_end',
        p_sort_dir: params.sort?.direction ?? 'asc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (SubscriptionAdminModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per subscription status, plus `all` — drives the list' tabs. */
export type SubscriptionAdminCounts = Record<SubscriptionStatus | 'all', number>;

/**
 * Per-status counts for the tab badges. The RPC honours every filter EXCEPT
 * status, so each badge reflects what that tab would show once selected. Shares
 * the `admin-subscriptions` key prefix so a list refresh refreshes the badges
 * alongside it.
 */
export function useSubscriptionAdminStatusCounts(filters: SubscriptionAdminFilters) {
  return useQuery({
    queryKey: ['admin-subscriptions', 'counts', filters] as const,
    queryFn: async (): Promise<SubscriptionAdminCounts> => {
      const { data, error } = await supabase.rpc('count_subscriptions_admin_by_status', {
        p_search: filters.search ?? null,
        p_plan_id: filters.planId ?? null,
        p_expiring_days: filters.expiringSoon ? EXPIRING_SOON_DAYS : null,
        p_needs_review: filters.needsReview ? true : null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: SubscriptionStatus; count: number | string }[];
      const base = SUBSCRIPTION_STATUSES.reduce(
        (acc, status) => ({ ...acc, [status]: 0 }),
        {} as SubscriptionAdminCounts,
      );
      return byStatus.reduce(
        (acc, { status, count }) => {
          const n = Number(count);
          acc[status] = n;
          acc.all += n;
          return acc;
        },
        { ...base, all: 0 },
      );
    },
  });
}

/** A pricing plan reduced to what the Subscriptions plan filter needs. */
export type PricingPlanOption = { id: string; name: string };

/**
 * All pricing plans as filter options, active or not — a subscription can sit on
 * a since-retired plan, and hiding that plan would make those rows unfilterable.
 */
export function usePricingPlanOptions() {
  return useQuery({
    queryKey: ['pricing-plan-options'] as const,
    queryFn: async (): Promise<PricingPlanOption[]> => {
      const { data, error } = await supabase.rpc('list_pricing_plan_options');
      if (error) throw error;
      return (data ?? []) as PricingPlanOption[];
    },
  });
}

const PLAN_COLUMNS =
  'id,key,name,tagline,description,highlight,price,currency,billing_cycle,is_active,trial_days,sort_order,features';

export function usePlansAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-plans', params, () =>
      paginate<PlanModel>(
        applyFilters(
          supabase.from('pricing_plans').select(PLAN_COLUMNS, { count: 'exact' }),
          params.filters,
        ),
        params,
        { field: 'sort_order', ascending: true },
      ),
    ),
  );
}

/** A single plan by id — drives the plan detail page. */
export function usePlan(id: string) {
  return useQuery({
    queryKey: ['plan', id],
    enabled: !!id,
    queryFn: async (): Promise<PlanDetailModel> => {
      const { data, error } = await supabase
        .from('pricing_plans')
        .select(`${PLAN_COLUMNS},created_at,updated_at`)
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as unknown as PlanDetailModel;
    },
  });
}

// Subscriber counts for the plan detail KPI row. Each tile is a head+count
// query filtered to this plan; soft-deleted subscriptions are excluded so the
// numbers match the Subscriptions list.
export function usePlanKpis(id: string) {
  return useQuery({
    queryKey: ['plan-kpis', id],
    enabled: !!id,
    queryFn: async (): Promise<PlanKpis> => {
      const base = () =>
        supabase
          .from('subscriptions')
          .select('id', { count: 'exact', head: true })
          .eq('plan_id', id)
          .is('deleted_at', null);
      const [subscribers, active, trialing, expired] = await Promise.all([
        count(base()),
        count(base().eq('status', 'active')),
        count(base().eq('status', 'trialing')),
        count(base().eq('status', 'expired')),
      ]);
      return { subscribers, active, trialing, expired };
    },
  });
}

export function useBookingsAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-bookings', params, () =>
      paginate<BookingModel>(
        supabase
          .from('bookings')
          .select(
            'id,reference_no,status,event_date,amount,currency,payment_type,payment_terms_status,' +
              `${BOOKING_PAYMENT_WINDOW_COLUMNS},vendors(business_name)`,
            {
              count: 'exact',
            },
          ),
        params,
        { field: 'event_date', ascending: false },
      ),
    ),
  );
}

/**
 * One booking with both parties, the quotation behind it and the escrow in
 * front of it, in a single call.
 *
 * An RPC rather than a PostgREST select with embeds: three of the four halves
 * are optional, and four requests to render one screen leaves the page in a
 * partially-loaded state for most of its life. The server also resolves the
 * actor ids to names, which a browser-side join could only do with two more
 * round trips.
 */
export function useBookingAdmin(id: string) {
  return useQuery({
    queryKey: ['admin-booking', id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_booking_admin', { p_booking_id: id });
      if (error) throw error;
      return data as BookingAdminModel;
    },
    enabled: !!id,
  });
}

/**
 * The settlement request on one booking, or `null` when the vendor has not
 * asked to be paid yet.
 *
 * Read as a table rather than folded into `get_booking_admin`: it changes on
 * its own clock (a client answering, a vendor consenting, a cron escalating)
 * and the console subscribes to it, so it wants its own cache key rather than
 * dragging the whole booking projection through every refresh.
 */
export function useBookingSettlementAdmin(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['admin-settlement', bookingId],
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
export function useSettlementEventsAdmin(requestId: string | undefined) {
  return useQuery({
    queryKey: ['admin-settlement-events', requestId],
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
 * The booking's merged activity trail — status changes, escrow events, payment
 * attempts and admin overrides, already interleaved by the server.
 *
 * Kept as its own query rather than folded into `useBookingAdmin` because it
 * is the one part of the page that grows without bound, and because a status
 * write invalidates it on a different cadence from the booking row itself.
 */
export function useBookingActivity(id: string) {
  return useQuery({
    queryKey: ['admin-booking-activity', id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_booking_activity', { p_booking_id: id });
      if (error) throw error;
      return (data ?? []) as BookingActivityModel[];
    },
    enabled: !!id,
  });
}

/**
 * One quotation, whole, for the console's detail page.
 *
 * A SECURITY DEFINER RPC rather than a PostgREST select with an embedded
 * `quotation_items(...)`. That embed resolves to an empty array for an
 * operations admin and always has: `q_items_rw` names the client and the vendor
 * owner and nobody else, so the console could read that a quote totalled 4.2m
 * and not one line of what made it up. The RPC checks `quotations.read` in its
 * body and discloses exactly one quotation.
 *
 * Returns `null` for a deleted or unknown id — the page renders an empty state
 * for that rather than an error.
 */
export function useQuotationAdmin(id: string) {
  return useQuery({
    queryKey: ['admin-quotation', id],
    enabled: !!id,
    queryFn: async (): Promise<AdminQuotationDetailModel | null> => {
      const { data, error } = await supabase.rpc('get_quotation_admin', {
        p_quotation_id: id,
      });
      if (error) throw error;
      return (data as AdminQuotationDetailModel | null) ?? null;
    },
  });
}

/**
 * A quotation's status trail. A plain select, unlike the quotation itself:
 * `q_hist_read` already admits `quotations.read`, so the console can read this
 * table directly and no function is needed for it.
 */
export function useQuotationStatusHistory(id: string) {
  return useQuery({
    queryKey: ['admin-quotation-history', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_status_history')
        .select('id,from_status,to_status,reason,occurred_at')
        .eq('quotation_id', id)
        .order('occurred_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as QuotationStatusEventModel[];
    },
  });
}

export function useQuotationsAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-quotations', params, () =>
      paginate<QuotationModel>(
        supabase
          .from('quotations')
          .select('id,reference_no,status,total,currency,created_at,vendors(business_name)', {
            count: 'exact',
          }),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

// Non-status filters for the admin Events list. Every field is optional; an
// omitted field means "no constraint on that dimension". `status` is tracked
// separately (see `EventAdminParams`) because the status tabs and their count
// badges consume it differently from the free-text/attribute filters.
export type EventAdminFilters = {
  /** Debounced free-text term matched against title + location. */
  search?: string;
  /** `event_source` value ('admin' | 'client'), or `undefined` for any. */
  source?: string;
  /** `true`/`false` to constrain on `is_public`; `undefined` for any. */
  isPublic?: boolean;
  /** Inclusive lower bound on `event_date` (yyyy-mm-dd), or `undefined`. */
  dateFrom?: string;
  /** Inclusive upper bound on `event_date` (yyyy-mm-dd), or `undefined`. */
  dateTo?: string;
};

/** Everything the paginated Events query needs: a page + sort + all filters. */
export type EventAdminParams = EventAdminFilters & {
  page: number;
  pageSize: number;
  sort?: SortModel;
  /** `event_status` value, or `undefined` for the "All" tab. */
  status?: string;
};

// Deleting an event is a soft delete — a database trigger stamps `deleted_at`
// and cancels the physical delete. The `search_events_admin` RPC already
// excludes tombstoned rows and does search + filter + sort + paginate + count
// server-side, returning each row with a window `total_count`, so the whole
// list is one round trip regardless of which controls are active.
export function useEventsAdmin(params: EventAdminParams) {
  return useQuery({
    queryKey: ['admin-events', params] as const,
    queryFn: async (): Promise<Paged<EventModel>> => {
      const { data, error } = await supabase.rpc('search_events_admin', {
        p_search: params.search ?? null,
        p_status: params.status ?? null,
        p_source: params.source ?? null,
        p_is_public: params.isPublic ?? null,
        p_date_from: params.dateFrom ?? null,
        p_date_to: params.dateTo ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (EventModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Row count per event status, plus `all` — drives the Events list' tabs. */
export type EventAdminCounts = Record<EventStatus | 'all', number>;

/**
 * Per-status counts for the tab badges. The RPC honours every filter EXCEPT
 * status, so each badge reflects what that tab would show once selected. Shares
 * the `admin-events` key prefix so a create/edit/status/delete mutation's
 * existing invalidation refreshes the badges alongside the list.
 */
export function useEventAdminStatusCounts(filters: EventAdminFilters) {
  return useQuery({
    queryKey: ['admin-events', 'counts', filters] as const,
    queryFn: async (): Promise<EventAdminCounts> => {
      const { data, error } = await supabase.rpc('count_events_admin_by_status', {
        p_search: filters.search ?? null,
        p_source: filters.source ?? null,
        p_is_public: filters.isPublic ?? null,
        p_date_from: filters.dateFrom ?? null,
        p_date_to: filters.dateTo ?? null,
      });
      if (error) throw error;
      const byStatus = (data ?? []) as { status: EventStatus; count: number | string }[];
      const base = EVENT_STATUSES.reduce(
        (acc, status) => ({ ...acc, [status]: 0 }),
        {} as EventAdminCounts,
      );
      return byStatus.reduce(
        (acc, { status, count }) => {
          const n = Number(count);
          acc[status] = n;
          acc.all += n;
          return acc;
        },
        { ...base, all: 0 },
      );
    },
  });
}

/** The full editable event behind the edit drawer. `''` keeps it disabled. */
export function useEvent(id: string) {
  return useQuery({
    queryKey: ['event', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select(
          'id,posted_by,source,title,description,event_type_id,event_date,location,' +
            'budget_min,budget_max,currency,status,is_public,cover_image_url,created_at,' +
            'event_type:event_types(key,name),' +
            'poster:profiles!posted_by(full_name,email,phone)',
        )
        .eq('id', id)
        .is('deleted_at', null)
        .single();
      if (error) throw error;
      return data as unknown as EventDetailModel;
    },
  });
}

// --- single event + related vendor engagement (detail page) -----------------
// The event detail page works the vendors that engaged with an event. Reads go
// through SECURITY DEFINER RPCs gated on `events.manage` because that admin has
// no direct RLS read on `quotations`/`quotation_items` and shouldn't need the
// finance grants just to triage an event. Each list returns a window
// `total_count`, so a page is one round trip (same contract as the admin lists).

/** Headline engagement counts (interested / shortlisted / declined / quotes). */
export function useEventEngagementKpis(id: string) {
  return useQuery({
    queryKey: ['event-engagement', id],
    enabled: !!id,
    queryFn: async (): Promise<EventEngagementKpis> => {
      const { data, error } = await supabase.rpc('event_engagement_counts', { p_event_id: id });
      if (error) throw error;
      const row = (data ?? [])[0] as Record<string, number | string> | undefined;
      return {
        interested: Number(row?.interested ?? 0),
        shortlisted: Number(row?.shortlisted ?? 0),
        declined: Number(row?.declined ?? 0),
        quotations: Number(row?.quotations ?? 0),
      };
    },
  });
}

/** Vendors that expressed interest in an event, server-paginated. */
export function useEventInterests(id: string, params: PageParams) {
  return useQuery({
    queryKey: ['event-interests', id, params] as const,
    enabled: !!id,
    queryFn: async (): Promise<Paged<EventInterestModel>> => {
      const { data, error } = await supabase.rpc('search_event_interests', {
        p_event_id: id,
        p_status: params.filters?.status ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (EventInterestModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Quotations submitted against an event, server-paginated. */
export function useEventQuotations(id: string, params: PageParams) {
  return useQuery({
    queryKey: ['event-quotations', id, params] as const,
    enabled: !!id,
    queryFn: async (): Promise<Paged<EventQuotationModel>> => {
      const { data, error } = await supabase.rpc('search_event_quotations', {
        p_event_id: id,
        p_status: params.filters?.status ?? null,
        p_sort_field: params.sort?.field ?? 'created_at',
        p_sort_dir: params.sort?.direction ?? 'desc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (EventQuotationModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/** Fetch the full quotation document (header + line items) for the PDF export. */
export async function fetchQuotationDocument(quotationId: string): Promise<QuotationDocument> {
  const { data, error } = await supabase.rpc('get_event_quotation', {
    p_quotation_id: quotationId,
  });
  if (error) throw error;
  return data as QuotationDocument;
}

export function useReviewReports() {
  return useQuery({
    queryKey: ['review-reports'],
    queryFn: async () => {
      const { data } = await supabase
        .from('review_reports')
        .select('id,reason,status,created_at,reviews(id,rating,body,vendor_id)')
        .order('created_at', { ascending: false });
      return (data ?? []) as ReviewReportModel[];
    },
  });
}

export function useMessageFlags() {
  return useQuery({
    queryKey: ['message-flags'],
    queryFn: async () => {
      const { data } = await supabase
        .from('message_flags')
        .select('id,reason,status,created_at,messages(id,body,conversation_id)')
        .order('created_at', { ascending: false });
      return (data ?? []) as MessageFlagModel[];
    },
  });
}

// Case-insensitive "contains" across the fields an admin scans by, with the
// PostgREST logical operators a user might type stripped so a search term can't
// rewrite the query.
function templateSearchClause(search: string): string {
  const s = `%${search.replace(/[%,()]/g, '')}%`;
  return `trigger_key.ilike.${s},subject.ilike.${s}`;
}

// Notification templates: channel filter + free-text search arrive via
// `params.filters` so they're part of the react-query cache key, and filtering
// happens server-side so the `exact` count keeps pagination honest.
export function useNotificationTemplates(params: PageParams) {
  return useQuery(
    pagedOptions('notification-templates', params, () => {
      const f = params.filters ?? {};
      let q = supabase
        .from('notification_templates')
        .select('id,trigger_key,channel,subject,locale,is_active', { count: 'exact' });
      if (f.channel) q = q.eq('channel', f.channel);
      if (f.search) q = q.or(templateSearchClause(f.search));
      return paginate<NotificationTemplateModel>(q, params, {
        field: 'trigger_key',
        ascending: true,
      });
    }),
  );
}

export type NotificationTemplateStats = {
  all: number;
  email: number;
  in_app: number;
  whatsapp: number;
  active: number;
};

// KPI + tab-badge counts for the templates page. Mirrors the list's search so
// the tiles and channel tabs always match what the table can show.
export function useNotificationTemplateStats(search?: string) {
  return useQuery({
    queryKey: ['notification-template-stats', search ?? null] as const,
    queryFn: async (): Promise<NotificationTemplateStats> => {
      const base = () => {
        let q = supabase
          .from('notification_templates')
          .select('id', { count: 'exact', head: true });
        if (search) q = q.or(templateSearchClause(search));
        return q;
      };
      const [all, email, inApp, whatsapp, active] = await Promise.all([
        count(base()),
        count(base().eq('channel', 'email')),
        count(base().eq('channel', 'in_app')),
        count(base().eq('channel', 'whatsapp')),
        count(base().eq('is_active', true)),
      ]);
      return { all, email, in_app: inApp, whatsapp, active };
    },
  });
}

// =====================================================================
// SERVICE CATALOGUE (service_categories, service_regions)
// =====================================================================

// Case-insensitive "contains" across name + key, with the PostgREST logical
// operators a user might type stripped so a search term can't rewrite the query.
function refSearchClause(search: string): string {
  const s = `%${search.replace(/[%,()]/g, '')}%`;
  return `name.ilike.${s},key.ilike.${s}`;
}

// `service_categories` has one FK to itself (parent_id), so the embed needs no
// disambiguation beyond naming it.
const SERVICE_CATEGORY_COLUMNS =
  'id,key,name,parent_id,icon,is_active,sort_order,parent:service_categories!parent_id(name)';

export function useServiceCategoriesAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-service-categories', params, () => {
      const f = params.filters ?? {};
      let q = supabase
        .from('service_categories')
        .select(SERVICE_CATEGORY_COLUMNS, { count: 'exact' });
      if (f.is_active) q = q.eq('is_active', f.is_active);
      if (f.parent_id) q = q.eq('parent_id', f.parent_id);
      if (f.search) q = q.or(refSearchClause(f.search));
      return paginate<ServiceCategoryModel>(q, params, { field: 'name', ascending: true });
    }),
  );
}

/**
 * Every category as `{ id, name }`, unpaginated — feeds the parent-category
 * select, which must offer categories beyond whatever page the admin list is
 * currently showing.
 */
export function useServiceCategoryOptions() {
  return useQuery({
    queryKey: ['service-category-options'] as const,
    queryFn: async (): Promise<ServiceCategoryOption[]> => {
      const { data, error } = await supabase
        .from('service_categories')
        .select('id,name')
        .order('name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as ServiceCategoryOption[];
    },
  });
}

/**
 * One past the highest `sort_order` currently in `service_categories` — the
 * default offered when creating a new category, so an admin isn't left
 * guessing a number and doesn't accidentally collide with an existing row's
 * position. `0` when the table is empty.
 */
export function useNextServiceCategorySortOrder() {
  return useQuery({
    queryKey: ['service-category-next-sort-order'] as const,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase
        .from('service_categories')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data?.[0]?.sort_order ?? -1) + 1;
    },
  });
}

// --- event types ------------------------------------------------------------
// The occasion vocabulary. Same reference-table treatment as the service
// catalogue above, and the same three reads: a paginated admin list, the full
// option list for form selects, and the next free sort order.

const EVENT_TYPE_COLUMNS = 'id,key,name,icon,is_active,sort_order';

export function useEventTypesAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-event-types', params, () => {
      const f = params.filters ?? {};
      let q = supabase.from('event_types').select(EVENT_TYPE_COLUMNS, { count: 'exact' });
      if (f.is_active) q = q.eq('is_active', f.is_active);
      if (f.search) q = q.or(refSearchClause(f.search));
      return paginate<EventTypeModel>(q, params, { field: 'sort_order', ascending: true });
    }),
  );
}

/**
 * Every event type in display order, for the event form's occasion select.
 *
 * Inactive types are included rather than filtered out: an event already
 * pointing at a retired occasion has to keep showing it, or opening the edit
 * drawer would blank the field and saving would silently clear the type. The
 * picker marks them instead — see `useEventTypeSelectOptions`.
 */
export function useEventTypeOptions() {
  return useQuery({
    queryKey: ['event-type-options'] as const,
    queryFn: async (): Promise<EventTypeOption[]> => {
      const { data, error } = await supabase
        .from('event_types')
        .select('id,name,is_active')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as EventTypeOption[];
    },
  });
}

/** One past the highest `sort_order` in `event_types`. See
 * `useNextServiceCategorySortOrder` for why this exists. */
export function useNextEventTypeSortOrder() {
  return useQuery({
    queryKey: ['event-type-next-sort-order'] as const,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase
        .from('event_types')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data?.[0]?.sort_order ?? -1) + 1;
    },
  });
}

const SERVICE_REGION_COLUMNS = 'id,key,name,scope,is_active,sort_order';

export function useServiceRegionsAdmin(params: PageParams) {
  return useQuery(
    pagedOptions('admin-service-regions', params, () => {
      const f = params.filters ?? {};
      let q = supabase.from('service_regions').select(SERVICE_REGION_COLUMNS, { count: 'exact' });
      if (f.is_active) q = q.eq('is_active', f.is_active);
      if (f.scope) q = q.eq('scope', f.scope);
      if (f.search) q = q.or(refSearchClause(f.search));
      return paginate<ServiceRegionModel>(q, params, { field: 'sort_order', ascending: true });
    }),
  );
}

/** One past the highest `sort_order` currently in `service_regions`. See
 * `useNextServiceCategorySortOrder` for why this exists. */
export function useNextServiceRegionSortOrder() {
  return useQuery({
    queryKey: ['service-region-next-sort-order'] as const,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase
        .from('service_regions')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data?.[0]?.sort_order ?? -1) + 1;
    },
  });
}

export function useSettings(params: PageParams) {
  return useQuery(
    pagedOptions('settings', params, () =>
      paginate<SettingModel>(
        supabase.from('platform_settings').select('id,key,value,description', { count: 'exact' }),
        params,
        { field: 'key', ascending: true },
      ),
    ),
  );
}

// Embeds the actor profile (with its roles) and the before/after row snapshots
// so the UI can render human names, roles, and what actually changed instead of
// bare UUIDs. `profiles!actor_id` disambiguates the single FK to profiles; the
// nested `user_roles!..._profile_id_fkey` picks the assignment FK (not granted_by).
/**
 * The audit log, read through `search_audit_logs` (20260904000005) rather than
 * as a PostgREST query.
 *
 * It moved server-side for two reasons. The filter set now includes
 * `actor_kind` and `correlation_id`, which replaced the old people-vs-system
 * binary — and that binary was never a property of the data: it was
 * `actor_id is null`, which is true of every webhook, every cron and every
 * reconciliation sweep alike. Filtering on the real column means the enum has
 * to be validated, and an unrecognised value must be REFUSED rather than
 * dropped, because silently showing every row while the toolbar says one kind
 * is selected is the worst of the available behaviours.
 *
 * The second reason is the actor's name and roles. They come from `profiles`
 * and `user_roles`, which an `audit.read` holder cannot necessarily read
 * directly — the same reason `get_payment_admin` is an RPC. The function
 * resolves them under its own privileges.
 */
export function useAuditLogs(params: PageParams) {
  return useQuery(
    pagedOptions('audit', params, async (): Promise<Paged<AuditLogModel>> => {
      const f = params.filters ?? {};
      const { data, error } = await supabase.rpc('search_audit_logs', {
        // `op` matches the auto-generated `${op}_${table}` action prefix.
        p_op: f.op ?? null,
        p_entity_type: f.entity_type ?? null,
        p_actor_kind: f.actor_kind ?? null,
        p_correlation: f.correlation_id ?? null,
        p_actor_id: f.actor_id ?? null,
        p_from: f.from ?? null,
        p_to: f.to ?? null,
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const doc = (data ?? { total: 0, rows: [] }) as {
        total: number;
        rows: AuditLogModel[];
      };
      return { rows: doc.rows ?? [], total: Number(doc.total ?? 0) };
    }),
  );
}

/**
 * One payment's whole life on a single ordered axis — every audit row,
 * provider message, delivery, ledger posting, escrow event and notification
 * that shares its correlation id.
 *
 * Not paginated on purpose. A trace is read end to end or it is not a trace:
 * the value is the ordering, and a first page of twenty-five rows that stops
 * midway through a settlement answers nothing. A single checkout produces on
 * the order of twenty rows even when it goes wrong, and the RPC is indexed on
 * `correlation_id` in all seven tables.
 */
export function usePaymentTrace(correlationId: string | null | undefined) {
  return useQuery({
    queryKey: ['payment-trace', correlationId] as const,
    enabled: Boolean(correlationId),
    queryFn: async (): Promise<PaymentTraceRow[]> => {
      const { data, error } = await supabase.rpc('get_payment_trace', {
        p_correlation_id: correlationId,
      });
      if (error) throw error;
      return (data ?? []) as PaymentTraceRow[];
    },
  });
}

export function useRetention(params: PageParams) {
  return useQuery(
    pagedOptions('retention', params, () =>
      paginate<RetentionPolicyModel>(
        supabase
          .from('data_retention_policies')
          .select('id,data_category,retention_period,action_on_expiry,legal_hold,description', {
            count: 'exact',
          }),
        params,
        { field: 'data_category', ascending: true },
      ),
    ),
  );
}

export function useErasureRequests(params: PageParams) {
  return useQuery(
    pagedOptions('erasure', params, () =>
      paginate<ErasureRequestModel>(
        supabase
          .from('erasure_requests')
          .select('id,status,notes,created_at,profiles:profile_id(full_name,email)', {
            count: 'exact',
          }),
        params,
        { field: 'created_at', ascending: false },
      ),
    ),
  );
}

// shared inbox
// ---------- Messaging ----------

/** Query keys the realtime subscription invalidates. */
export const MESSAGING_KEYS = {
  conversations: ['conversations'] as const,
  unreadTotal: ['unread-messages'] as const,
  thread: (id: string) => ['messages', id] as const,
};

// PostgREST infers a row type from the *literal* text of the select, so this
// must stay a single string literal — concatenating it widens the type to
// `string` and the query starts returning `GenericStringError[]`.
const MESSAGE_SELECT =
  'id,sender_id,body,created_at,edited_at,is_system,moderation_status,message_attachments(id,storage_path,file_name,mime_type,size_bytes,scan_status)';

/**
 * The inbox, with the counterparty, preview and unread count already resolved
 * by `get_my_conversations()`.
 *
 * This replaces three round trips: the conversation select, a limit-1 lateral
 * embed on `messages` for each row's preview, and a separate fetch of the
 * admin's `conversation_participants` rows for read state. For an operator
 * holding `moderation.manage` the RPC returns every non-deleted conversation,
 * matching what `convo_read` already allowed.
 */
export function useConversations({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: MESSAGING_KEYS.conversations,
    // The inbox always wants this; the top bar's preview panel only wants it
    // once the operator opens the panel. Same key either way, so the page finds
    // a warm cache when the panel got there first — which matters more here
    // than elsewhere, since a moderator's list is every thread on the platform.
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_my_conversations');
      if (error) throw error;
      return (data ?? []) as ConversationModel[];
    },
  });
}

/** Single number for the sidebar badge. Excludes muted threads. */
export function useUnreadMessageCount() {
  return useQuery({
    queryKey: MESSAGING_KEYS.unreadTotal,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_unread_message_count');
      if (error) throw error;
      return (data as number) ?? 0;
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

/** Rows fetched per notification feed page. */
export const NOTIFICATIONS_PAGE_SIZE = 25;

export type NotificationPage = {
  rows: NotificationModel[];
  /** Exact server-side total, so counts stay honest while only a page is loaded. */
  total: number;
};

/**
 * The notification feed, newest first, paged for "Load more". `count: 'exact'`
 * rides along on the same request, so the summary tiles report the true totals
 * rather than whatever happens to be loaded.
 */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<NotificationPage> => {
      const from = pageParam * NOTIFICATIONS_PAGE_SIZE;
      const { data, count } = await supabase
        .from('notifications')
        .select('id,trigger_key,title,body,data,channel,read_at,created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, from + NOTIFICATIONS_PAGE_SIZE - 1);
      return { rows: (data ?? []) as NotificationModel[], total: count ?? 0 };
    },
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((n, p) => n + p.rows.length, 0);
      // Stop on a short page too: `total` can shrink under us if rows are purged
      // between requests, and an empty page would otherwise loop forever.
      if (lastPage.rows.length === 0 || loaded >= lastPage.total) return undefined;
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
        .select('id,trigger_key,title,body,data,channel,read_at,created_at')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as NotificationModel[];
    },
  });
}

/**
 * Stamp one notification read.
 *
 * The RPC rather than an update: the browser has no UPDATE policy on
 * `notifications`, and `mark_notification_read` is the SECURITY DEFINER path
 * the detail pane already uses.
 */
export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('mark_notification_read', { p_notification_id: id });
      if (error) throw error;
    },
    onSuccess: async () => {
      // Both keys: `notifications` drives the feed and its preview, `unread`
      // the badges.
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['notifications'] }),
        qc.invalidateQueries({ queryKey: ['unread'] }),
      ]);
    },
  });
}

/** Stamp every unread notification for the signed-in operator. */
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

// ---------------------------------------------------------------------------
// Security · blocked accounts
// ---------------------------------------------------------------------------

export type BlockedAccountParams = PageParams & {
  kind?: string;
  role?: string;
  search?: string;
};

/**
 * One page of accounts that cannot currently sign in — rate-limiter lockouts
 * and admin suspensions, unioned server-side.
 *
 * An RPC rather than a table select because the lockout half is an aggregate:
 * "how many denials since the last success inside the window" cannot be
 * expressed over PostgREST, and re-deriving it in the browser would mean
 * shipping every attempt row to the client — more personal data over the wire,
 * for a number the database can produce. It also keeps the page's definition of
 * "locked" identical to the one `portal_lockout_active` enforces at sign-in.
 *
 * Sorting is fixed server-side (locked first, most recent first), so `sort` is
 * deliberately absent from the params the RPC receives.
 */
export function useBlockedAccounts(params: BlockedAccountParams) {
  return useQuery({
    queryKey: ['blocked-accounts', params] as const,
    queryFn: async (): Promise<Paged<BlockedAccountModel>> => {
      const { data, error } = await supabase.rpc('list_blocked_accounts', {
        p_kind: params.kind ?? null,
        p_role: params.role ?? null,
        p_search: params.search ?? null,
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (BlockedAccountModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

// ---------- Vendor service coverage ----------

/**
 * The active regions a vendor can be given coverage for, ordered as the
 * reference table lists them. Reference data, so cached for the session.
 *
 * Deliberately separate from `useServiceRegionsAdmin`, which is the paged,
 * filterable read behind the Service Regions admin table — that one answers
 * "manage the reference list", this one answers "what can I tick".
 */
export function useServiceRegionOptions() {
  return useQuery({
    queryKey: ['service-region-options'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_regions')
        .select('id,key,name,scope,is_active,sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as ServiceRegionModel[];
    },
  });
}

/**
 * The regions a vendor currently covers, as reference keys. Readable by staff
 * since 0806 widened `vsr_read` to include `vendor.manage` — before that this
 * returned nothing for any vendor who wasn't already public.
 */
export function useVendorCoverage(vendorId: string) {
  return useQuery({
    queryKey: ['vendor-coverage', vendorId],
    enabled: Boolean(vendorId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_service_regions')
        .select('service_regions(key)')
        .eq('vendor_id', vendorId);
      if (error) throw error;
      return ((data ?? []) as { service_regions: { key: string } | { key: string }[] | null }[])
        .map((row) =>
          Array.isArray(row.service_regions) ? row.service_regions[0] : row.service_regions,
        )
        .map((region) => region?.key)
        .filter((key): key is string => Boolean(key));
    },
  });
}

/**
 * Replaces a vendor's coverage with `keys`.
 *
 * Goes through `set_vendor_service_regions`, which authorises staff by
 * `vendor.manage` — the table's own write policy is owner-only, so a direct
 * insert from here would be rejected by RLS. The RPC also applies the delete
 * and the insert as one unit, which two statements from the browser could not.
 */
export function useSetVendorCoverage(vendorId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (keys: string[]) => {
      const { error } = await supabase.rpc('set_vendor_service_regions', {
        p_vendor_id: vendorId,
        p_keys: keys,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-coverage', vendorId] }),
  });
}

// =====================================================================
// MARKETING (newsletter_campaigns, marketing_subscriptions, email_suppressions)
//
// Campaign reads go through PostgREST — RLS on the tables already gates them on
// `marketing.manage`. Everything that MOVES a campaign goes through an RPC
// instead, because those checks (is it still a draft, does it have recipients,
// is the address suppressed) have to hold against a concurrent second admin,
// and a browser cannot enforce them.
// =====================================================================

const CAMPAIGN_LIST_SELECT =
  'id,title,subject,preheader,audience,topic,status,scheduled_at,started_at,completed_at,' +
  'error,recipient_count,sent_count,failed_count,created_at';

// Case-insensitive "contains" across the internal title and the subject line,
// with the PostgREST logical operators stripped so a search term can't rewrite
// the query. Same treatment as every other search clause in this file.
function campaignSearchClause(search: string): string {
  const s = `%${search.replace(/[%,()]/g, '')}%`;
  return `title.ilike.${s},subject.ilike.${s}`;
}

export function useNewsletterCampaigns(params: PageParams) {
  return useQuery(
    pagedOptions('newsletter-campaigns', params, () => {
      const f = params.filters ?? {};
      let q = supabase
        .from('newsletter_campaigns')
        .select(CAMPAIGN_LIST_SELECT, { count: 'exact' });
      if (f.status) q = q.eq('status', f.status);
      if (f.audience) q = q.eq('audience', f.audience);
      if (f.search) q = q.or(campaignSearchClause(f.search));
      return paginate<NewsletterCampaignModel>(q, params, {
        field: 'created_at',
        ascending: false,
      });
    }),
  );
}

export type NewsletterCampaignCounts = {
  all: number;
  draft: number;
  scheduled: number;
  sending: number;
  sent: number;
};

export function useNewsletterCampaignCounts(search?: string) {
  return useQuery({
    queryKey: ['newsletter-campaign-counts', search ?? null] as const,
    queryFn: async (): Promise<NewsletterCampaignCounts> => {
      const base = () => {
        let q = supabase.from('newsletter_campaigns').select('id', { count: 'exact', head: true });
        if (search) q = q.or(campaignSearchClause(search));
        return q;
      };
      const [all, draft, scheduled, sending, sent] = await Promise.all([
        count(base()),
        count(base().eq('status', 'draft')),
        count(base().eq('status', 'scheduled')),
        count(base().eq('status', 'sending')),
        count(base().eq('status', 'sent')),
      ]);
      return { all, draft, scheduled, sending, sent };
    },
  });
}

export function useNewsletterCampaign(id: string | undefined) {
  return useQuery({
    queryKey: ['newsletter-campaign', id] as const,
    enabled: Boolean(id),
    queryFn: async (): Promise<NewsletterCampaignDetail> => {
      const { data, error } = await supabase
        .from('newsletter_campaigns')
        .select(`${CAMPAIGN_LIST_SELECT},blocks,attested_by,attested_at`)
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data as unknown as NewsletterCampaignDetail;
    },
  });
}

/**
 * The pickable audience. Paginated server-side because "all vendors" is a list
 * nobody wants delivered to a browser in one response, and because the eligible
 * / ineligible split has to be computed against the same join the send uses.
 */
export function useNewsletterAudience(opts: {
  audience: NewsletterAudience;
  search?: string;
  page: number;
  pageSize: number;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: [
      'newsletter-audience',
      opts.audience,
      opts.search ?? null,
      opts.page,
      opts.pageSize,
    ] as const,
    enabled: opts.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ rows: NewsletterAudienceRow[]; total: number }> => {
      const { data, error } = await supabase.rpc('admin_newsletter_audience', {
        p_audience: opts.audience,
        p_search: opts.search ?? null,
        p_limit: opts.pageSize,
        p_offset: opts.page * opts.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as NewsletterAudienceRow[];
      // `total_count` is a window function on every row, so an empty page
      // genuinely means zero rather than an unknown total.
      return { rows, total: rows[0]?.total_count ?? 0 };
    },
  });
}

export function useNewsletterAudienceCounts(opts: {
  audience: NewsletterAudience;
  search?: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: ['newsletter-audience-counts', opts.audience, opts.search ?? null] as const,
    enabled: opts.enabled ?? true,
    queryFn: async (): Promise<NewsletterAudienceCounts> => {
      const { data, error } = await supabase.rpc('admin_newsletter_audience_counts', {
        p_audience: opts.audience,
        p_search: opts.search ?? null,
      });
      if (error) throw error;
      return (
        ((data ?? [])[0] as NewsletterAudienceCounts) ?? {
          total: 0,
          eligible: 0,
          suppressed: 0,
          no_consent: 0,
        }
      );
    },
  });
}

export function useNewsletterStats(campaignId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['newsletter-stats', campaignId] as const,
    enabled: Boolean(campaignId) && enabled,
    queryFn: async (): Promise<NewsletterStats> => {
      const { data, error } = await supabase.rpc('admin_newsletter_stats', {
        p_campaign_id: campaignId!,
      });
      if (error) throw error;
      return (data ?? [])[0] as NewsletterStats;
    },
  });
}

// ─── Saved contact lists (address books) ──────────────────────────────────
//
// Reads are RPCs rather than PostgREST selects because both carry a derived
// column the browser must not compute for itself: `total_count` for paging, and
// `suppressed`, which is an anti-join against the suppression list. A picker
// that decided suppression client-side would be one forgotten filter away from
// showing an operator a person they cannot actually mail.

export function useContactLists(search?: string) {
  return useQuery({
    queryKey: ['contact-lists', search ?? null] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ContactListModel[]> => {
      const { data, error } = await supabase.rpc('admin_contact_lists', {
        p_search: search ?? null,
        p_limit: 100,
        p_offset: 0,
      });
      if (error) throw error;
      return (data ?? []) as ContactListModel[];
    },
  });
}

export function useContactListContacts(opts: {
  listId: string | null;
  search?: string;
  page: number;
  pageSize: number;
}) {
  return useQuery({
    queryKey: [
      'contact-list-contacts',
      opts.listId,
      opts.search ?? null,
      opts.page,
      opts.pageSize,
    ] as const,
    enabled: Boolean(opts.listId),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ rows: ContactListContactModel[]; total: number }> => {
      const { data, error } = await supabase.rpc('admin_contact_list_contacts', {
        p_list_id: opts.listId!,
        p_search: opts.search ?? null,
        p_limit: opts.pageSize,
        p_offset: opts.page * opts.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as ContactListContactModel[];
      return { rows, total: rows[0]?.total_count ?? 0 };
    },
  });
}

/**
 * Create an address book, or merge contacts into an existing one.
 *
 * `listId` null means "new list, this title". The RPC decides which of the two
 * happened, so nothing here has to check whether a title is taken before
 * writing — a check-then-write from the browser is a race that ends with two
 * books the operator cannot tell apart.
 */
export function useSaveContactList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      title: string;
      description?: string | null;
      contacts: NewsletterContact[];
      listId?: string | null;
    }): Promise<ContactListSaveResult> => {
      const { data, error } = await supabase.rpc('admin_contact_list_save', {
        p_title: input.title,
        p_description: input.description ?? null,
        p_contacts: input.contacts,
        p_list_id: input.listId ?? null,
      });
      if (error) throw error;
      return (data ?? [])[0] as ContactListSaveResult;
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['contact-lists'] });
      qc.invalidateQueries({ queryKey: ['contact-list-contacts', result?.list_id] });
    },
  });
}

export function useDeleteContactList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (listId: string) => {
      const { error } = await supabase.rpc('admin_contact_list_delete', { p_list_id: listId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contact-lists'] }),
  });
}

// ─── Subscriber register ──────────────────────────────────────────────────

function subscriberSearchClause(search: string): string {
  const s = `%${search.replace(/[%,()]/g, '')}%`;
  return `email.ilike.${s}`;
}

export function useMarketingSubscriptions(params: PageParams) {
  return useQuery(
    pagedOptions('marketing-subscriptions', params, () => {
      const f = params.filters ?? {};
      let q = supabase
        .from('marketing_subscriptions')
        .select(
          'id,email,topic,status,source,consent_text,consent_at,confirmed_at,unsubscribed_at,created_at',
          { count: 'exact' },
        );
      if (f.status) q = q.eq('status', f.status);
      if (f.topic) q = q.eq('topic', f.topic);
      if (f.search) q = q.or(subscriberSearchClause(f.search));
      return paginate<MarketingSubscriptionModel>(q, params, {
        field: 'created_at',
        ascending: false,
      });
    }),
  );
}

export type MarketingSubscriptionCounts = {
  all: number;
  subscribed: number;
  pending: number;
  unsubscribed: number;
  suppressed: number;
};

export function useMarketingSubscriptionCounts(search?: string) {
  return useQuery({
    queryKey: ['marketing-subscription-counts', search ?? null] as const,
    queryFn: async (): Promise<MarketingSubscriptionCounts> => {
      const base = () => {
        let q = supabase
          .from('marketing_subscriptions')
          .select('id', { count: 'exact', head: true });
        if (search) q = q.or(subscriberSearchClause(search));
        return q;
      };
      const suppressionBase = () => {
        let q = supabase.from('email_suppressions').select('id', { count: 'exact', head: true });
        if (search) q = q.or(subscriberSearchClause(search));
        return q;
      };
      const [all, subscribed, pending, unsubscribed, suppressed] = await Promise.all([
        count(base()),
        count(base().eq('status', 'subscribed')),
        count(base().eq('status', 'pending')),
        count(base().eq('status', 'unsubscribed')),
        count(suppressionBase()),
      ]);
      return { all, subscribed, pending, unsubscribed, suppressed };
    },
  });
}

export function useEmailSuppressions(params: PageParams) {
  return useQuery(
    pagedOptions('email-suppressions', params, () => {
      const f = params.filters ?? {};
      let q = supabase
        .from('email_suppressions')
        .select('id,email,reason,detail,created_at', { count: 'exact' });
      if (f.reason) q = q.eq('reason', f.reason);
      if (f.search) q = q.or(subscriberSearchClause(f.search));
      return paginate<EmailSuppressionModel>(q, params, { field: 'created_at', ascending: false });
    }),
  );
}

// ---------- Unpaid escrow bookings ----------

/** Which slice of the unpaid queue to show. `all` is both. */
export type UnpaidBookingState = 'all' | 'awaiting' | 'overdue';

/**
 * Every live offer on every published package of one vendor.
 *
 * The console reads this so the moderation view of a package shows the price a
 * client is actually being quoted, discount and all. An operator judging
 * whether a package is misleading has to see what the complainant saw — and a
 * showcase rendered at list price while the public one shows 20% off is the
 * console looking at a different offer from the one it is deciding about.
 *
 * Never gates the packages tab: a failure costs the cards their offer ribbons,
 * which is worse than having them and much better than an empty tab.
 */
export function useAdminVendorPackageOffers(vendorId?: string) {
  return useQuery({
    queryKey: ['admin-vendor-package-offers', vendorId] as const,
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

/** The tab an operator is filtering the offers console by. */
export type OfferStatusFilter =
  | 'all'
  | 'live'
  | 'scheduled'
  | 'paused'
  | 'suspended'
  | 'ended'
  | 'exhausted';

export type AdminOfferParams = PageParams & {
  search?: string;
  status?: OfferStatusFilter;
  vendorId?: string | null;
};

/**
 * One page of vendor offers, for moderation.
 *
 * An RPC rather than a PostgREST select for the same reason the unpaid queue
 * uses one: the row an operator triages spans the discount, the campaign above
 * it, the vendor running it, the packages it covers and its redemption tally —
 * and `offer_targets_package` is a function, not a join, so the "which packages"
 * column cannot be expressed as an embed at all.
 *
 * `admin_search_offers` checks `can_moderate_offers` itself and returns nothing
 * to an operator without it, which is why this hook has no permission gate: an
 * empty table for someone who may not moderate is the correct result, and a
 * client-side check would be a second place for the rule to live.
 */
export function useAdminOffers(params: AdminOfferParams) {
  return useQuery({
    queryKey: ['admin-offers', params] as const,
    queryFn: async (): Promise<Paged<AdminOfferModel>> => {
      const { data, error } = await supabase.rpc('admin_search_offers', {
        p_status: params.status && params.status !== 'all' ? params.status : null,
        p_search: params.search || null,
        p_vendor_id: params.vendorId ?? null,
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (AdminOfferModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * The tab badges.
 *
 * Its own read rather than counts derived from the page, because a page is 25
 * rows and a badge that says "Live (25)" when 60 are live is worse than no
 * badge. Shares the `admin-offers` key prefix so a suspension refreshes the
 * badges alongside the list it was performed from.
 */
export function useAdminOfferCounts() {
  return useQuery({
    queryKey: ['admin-offers', 'counts'] as const,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.rpc('admin_offer_counts');
      if (error) throw error;
      return Object.fromEntries(
        ((data ?? []) as { status: string; count: number | string }[]).map((row) => [
          row.status,
          Number(row.count),
        ]),
      );
    },
  });
}

/**
 * The three moderation writes, behind one hook.
 *
 * Together rather than as three, because they invalidate exactly the same
 * things and always appear on the same screen — and because suspending a
 * campaign clears its featured flag server-side, so a suspend has to refresh
 * what a feature would have.
 */
export function useOfferModeration() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-offers'] });

  const suspendDiscount = useMutation({
    mutationFn: async (input: { id: string; suspended: boolean; reason?: string }) => {
      const { error } = await supabase.rpc('admin_set_discount_suspended', {
        p_discount_id: input.id,
        p_suspended: input.suspended,
        p_reason: input.reason ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  const suspendPromotion = useMutation({
    mutationFn: async (input: { id: string; suspended: boolean; reason?: string }) => {
      const { error } = await supabase.rpc('admin_set_promotion_suspended', {
        p_promotion_id: input.id,
        p_suspended: input.suspended,
        p_reason: input.reason ?? null,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  const setFeatured = useMutation({
    mutationFn: async (input: { id: string; featured: boolean }) => {
      const { error } = await supabase.rpc('admin_set_promotion_featured', {
        p_promotion_id: input.id,
        p_featured: input.featured,
      });
      if (error) throw new Error(rpcErrorMessage(error));
    },
    onSuccess: invalidate,
  });

  return { suspendDiscount, suspendPromotion, setFeatured };
}

export type UnpaidBookingParams = PageParams & { search?: string; state?: UnpaidBookingState };

/**
 * One page of escrow bookings that are confirmed but have not been funded.
 *
 * An RPC rather than a PostgREST select: the row an operator triages on spans
 * the booking, both parties by name, and whether a checkout was ever opened —
 * and that last join has to be a LEFT one, because the booking whose client
 * never started paying is the single most important row in this queue and an
 * inner join would silently drop exactly it.
 */
export function useUnpaidBookings(params: UnpaidBookingParams) {
  return useQuery({
    queryKey: ['admin-unpaid-bookings', params] as const,
    queryFn: async (): Promise<Paged<UnpaidBookingModel>> => {
      const { data, error } = await supabase.rpc('search_unpaid_bookings_admin', {
        p_search: params.search || null,
        p_state: params.state && params.state !== 'all' ? params.state : null,
        p_sort_field: params.sort?.field ?? 'effective_due_at',
        p_sort_dir: params.sort?.direction ?? 'asc',
        p_limit: params.pageSize,
        p_offset: params.page * params.pageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (UnpaidBookingModel & { total_count: number | string })[];
      return { rows, total: Number(rows[0]?.total_count ?? 0) };
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * The queue's headline figures — the dashboard card and the list's tab badges.
 *
 * Shares the `admin-unpaid-bookings` key prefix so a nudge, an extension or a
 * cancellation refreshes the badges alongside the list it was performed from.
 */
export function useUnpaidBookingCounts(enabled = true) {
  return useQuery({
    queryKey: ['admin-unpaid-bookings', 'counts'] as const,
    queryFn: async (): Promise<UnpaidBookingCounts> => {
      const { data, error } = await supabase.rpc('count_unpaid_bookings_admin');
      if (error) throw error;
      return data as UnpaidBookingCounts;
    },
    enabled,
  });
}

/**
 * One booking's payment-window trail: the clock opening, every reminder and
 * chase, any extension, and how it ended.
 *
 * Read as a table rather than folded into `get_booking_admin` because it grows
 * on its own clock — a cron reminder, a vendor's nudge — and the console
 * subscribes to it, so it wants its own cache key rather than dragging the
 * whole booking projection through every refresh.
 */
export function useBookingPaymentEvents(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['booking-payment-events', bookingId] as const,
    queryFn: async (): Promise<BookingPaymentEventModel[]> => {
      const { data, error } = await supabase
        .from('booking_payment_events')
        .select('id,booking_id,kind,actor_id,actor_role,note,metadata,created_at')
        .eq('booking_id', bookingId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as BookingPaymentEventModel[];
    },
    enabled: !!bookingId,
  });
}

/**
 * Every package a vendor has, for the console's moderation tab.
 *
 * Unfiltered by visibility on purpose: an operator deciding whether a public
 * package should stay up needs to see the drafts beside it — a vendor who
 * publishes and unpublishes the same package around a complaint is a pattern
 * only a full list shows. The read policy grants this to `vendor.review` and
 * `vendor.manage` and to nobody else.
 *
 * Soft-deleted packages are excluded. A deleted package is off the market by
 * every measure the console cares about, and listing them would bury the ones
 * an operator can still act on.
 */
export function useVendorPackagesAdmin(vendorId?: string) {
  return useQuery({
    queryKey: ['admin-vendor-packages', vendorId],
    enabled: !!vendorId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quote_templates')
        .select(PACKAGE_ADMIN_COLUMNS)
        .eq('vendor_id', vendorId!)
        .is('deleted_at', null)
        .is('quote_template_items.tier_id', null)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as PackageModel[];
    },
  });
}

// --- public identifier lookup ------------------------------------------------

/**
 * Resolve a public identifier — `SV285K7BV9`, or a legacy `Q-7657H8YH` — to the
 * record it names.
 *
 * `enabled` is what makes this a search rather than a subscription: the hook is
 * mounted for the life of the page but only fires once the caller has a term
 * worth asking about, so an empty field costs nothing and every keystroke does
 * not become a round trip.
 *
 * `staleTime: Infinity` because the answer cannot change. An identifier resolves
 * to exactly one record forever — the registry never reissues one — so a repeat
 * search for the same string is served from cache. The only thing that could
 * shift is the record's *label*, which is not what an agent is here for.
 *
 * `retry: false`: the two ways this fails are a `forbidden` from the RPC's
 * `is_admin()` gate and a network error, and neither is improved by asking
 * again. A support agent typing an id wants an answer or a reason, quickly.
 */
export function usePublicIdLookup(query: string, enabled: boolean) {
  return useQuery({
    queryKey: ['public-id-lookup', query] as const,
    enabled: enabled && query.length > 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async (): Promise<PublicIdLookupModel | null> => {
      const { data, error } = await supabase.rpc('admin_lookup_public_id', { p_query: query });
      if (error) throw error;
      // The RPC returns a set; an empty term returns no rows at all, which is a
      // distinct case from the single `found: false` row a real miss produces.
      const row = (data as PublicIdLookupModel[] | null)?.[0];
      return row ?? null;
    },
  });
}
