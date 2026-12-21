import type { StatusTabOption } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import { one } from '@/lib/rel';
import type {
  EscrowBookingRefModel,
  EscrowModel,
  EscrowRefundModel,
  VendorNameRefModel,
} from '@/lib/types';

/**
 * The client's escrow rules in one place: which tab a row is in, whether it
 * needs them, how much is still held, and the next step in plain words. Pure
 * functions, so the table, the phone cards, the details modal and the export
 * all say the same thing.
 */

// ---------- Row facts ----------

export const vendorName = (e: EscrowModel) =>
  one<VendorNameRefModel>(e.vendors)?.business_name ?? 'Vendor';

export const bookingOf = (e: EscrowModel) => one<EscrowBookingRefModel>(e.bookings);

export const currencyOf = (e: EscrowModel) => e.currency ?? 'UGX';

/** Money a vendor is holding for, or has been paid: the dashboard's custody states. */
const CUSTODY = [
  'funded',
  'held',
  'awaiting_advance',
  'advance_released',
  'release_requested',
  'admin_review',
  'payout_approved',
];

/** Statuses in which `client_confirm_release` accepts a confirmation. */
const CONFIRMABLE = ['held', 'advance_released'];
/** Statuses in which `open_dispute` accepts a dispute (the booking page's rule). */
const DISPUTABLE = ['held', 'awaiting_advance', 'advance_released', 'release_requested'];

export const isFrozen = (e: EscrowModel) => !!e.timers_frozen_at || e.status === 'disputed';

/**
 * The client's half of the release is due: the vendor marked the booking
 * complete and money is still held. Same rule as the server (and the booking
 * page) — the old card offered "Confirm & release" on any held escrow, and the
 * RPC refused it with `booking_not_completed` until the event was done.
 */
export const needsYou = (e: EscrowModel) =>
  CONFIRMABLE.includes(e.status) && bookingOf(e)?.status === 'completed' && !isFrozen(e);

export const canDispute = (e: EscrowModel) => DISPUTABLE.includes(e.status) && !isFrozen(e);

/**
 * Still held by Sinnapi: what the client paid, less whatever has already been
 * sent to the vendor, in every custody state and while disputed (a dispute
 * freezes money, it does not release it).
 *
 * The same states and base as the dashboard's "Held in escrow"
 * (`client_dashboard_overview`), but it subtracts the advance by its release
 * timestamp rather than only in `advance_released`: the dashboard still counts
 * an advance already sent as held once the escrow moves on (approved,
 * disputed), so "held" + "sent" came to more than the client paid. Equal to
 * the dashboard in every other case.
 */
export function heldAmount(e: EscrowModel): number {
  if (!CUSTODY.includes(e.status) && e.status !== 'disputed') return 0;
  return Math.max(Number(e.gross_amount ?? 0) - releasedAmount(e), 0);
}

/**
 * Sent on to the vendor so far, from the release timestamps rather than the
 * status: a dispute or refund can follow an advance that has already gone out.
 */
export function releasedAmount(e: EscrowModel): number {
  const advance = e.advance_released_at ? Number(e.advance_amount ?? 0) : 0;
  const balance = e.balance_released_at ? Number(e.balance_amount ?? 0) : 0;
  // Rows settled before the timestamps existed: paid out means all of it.
  if (e.status === 'paid_out' && advance + balance === 0) return Number(e.agreed_amount ?? 0);
  return advance + balance;
}

/** What happens next, in the client's words. One line; the modal says more. */
export function nextStep(e: EscrowModel): string {
  switch (e.status) {
    case 'initiated':
    case 'failed':
      return 'Payment did not finish. Open the booking to try again';
    case 'disputed':
      return 'Our team is looking into the problem you reported';
    case 'refunded':
      return 'Your money was returned to you';
    case 'partially_refunded':
      return 'Part of your money was returned to you';
    case 'release_requested':
    case 'admin_review':
      return 'Sinnapi is checking the release to the vendor';
    case 'payout_approved':
      return 'The balance is on its way to the vendor';
    case 'paid_out':
      return 'Done. The vendor has been paid in full';
  }
  if (isFrozen(e)) return 'On hold while our team reviews this booking';
  if (needsYou(e)) return 'Confirm the service was delivered';
  if ((e.status === 'awaiting_advance' || e.status === 'held') && !e.advance_released_at) {
    if (e.advance_release_due_at && Number(e.advance_amount ?? 0) > 0) {
      return `Advance goes to the vendor on ${formatDate(e.advance_release_due_at)}`;
    }
  }
  return 'After your event, confirm the service was delivered';
}

// ---------- Tabs ----------

export type EscrowTab = 'all' | 'needs_you' | 'in_progress' | 'completed' | 'problems';

const TAB_LABELS: Record<EscrowTab, string> = {
  all: 'All',
  needs_you: 'Needs you',
  in_progress: 'In progress',
  completed: 'Completed',
  problems: 'Problems',
};

/** The one tab (besides All) a row belongs to. */
export function tabOf(e: EscrowModel): Exclude<EscrowTab, 'all'> {
  if (needsYou(e)) return 'needs_you';
  if (e.status === 'paid_out') return 'completed';
  if (CUSTODY.includes(e.status)) return 'in_progress';
  // disputed, refunded, partially_refunded, failed, initiated (never paid)
  return 'problems';
}

export const isEscrowTab = (v: string | null): v is EscrowTab => !!v && v in TAB_LABELS;
export const tabLabel = (tab: EscrowTab) => TAB_LABELS[tab];

export function tabOptions(
  counts: Record<EscrowTab, number> | undefined,
): StatusTabOption<EscrowTab>[] {
  return (Object.keys(TAB_LABELS) as EscrowTab[]).map((value) => ({
    value,
    label: TAB_LABELS[value],
    count: counts?.[value],
  }));
}

// ---------- Search & sort ----------

/** Vendor name or booking code, case-insensitive. */
export function matchesSearch(e: EscrowModel, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [vendorName(e), bookingOf(e)?.reference_no ?? ''].join(' ').toLowerCase().includes(needle);
}

export function compareBy(field: string, direction: 'asc' | 'desc') {
  const sign = direction === 'asc' ? 1 : -1;
  return (a: EscrowModel, b: EscrowModel) => {
    const av = field === 'gross_amount' ? Number(a.gross_amount ?? 0) : a.created_at;
    const bv = field === 'gross_amount' ? Number(b.gross_amount ?? 0) : b.created_at;
    return av < bv ? -sign : av > bv ? sign : 0;
  };
}

// ---------- Summary ----------

export type CurrencyTotal = { currency: string; amount: number };

export type EscrowSummary = {
  held: CurrencyTotal[];
  released: CurrencyTotal[];
  refunded: CurrencyTotal[];
  heldCount: number;
  counts: Record<EscrowTab, number>;
};

/** Per currency, never converted (the dashboard rule); largest first, zeros dropped. */
function byCurrency(items: { currency: string; amount: number }[]): CurrencyTotal[] {
  const map = new Map<string, number>();
  for (const { currency, amount } of items) map.set(currency, (map.get(currency) ?? 0) + amount);
  return [...map.entries()]
    .map(([currency, amount]) => ({ currency, amount }))
    .filter((t) => t.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

export function summarize(rows: EscrowModel[], refunds: EscrowRefundModel[]): EscrowSummary {
  const counts: Record<EscrowTab, number> = {
    all: rows.length,
    needs_you: 0,
    in_progress: 0,
    completed: 0,
    problems: 0,
  };
  for (const e of rows) counts[tabOf(e)] += 1;

  return {
    held: byCurrency(rows.map((e) => ({ currency: currencyOf(e), amount: heldAmount(e) }))),
    released: byCurrency(rows.map((e) => ({ currency: currencyOf(e), amount: releasedAmount(e) }))),
    refunded: byCurrency(
      refunds.map((r) => ({ currency: r.currency ?? 'UGX', amount: Number(r.amount ?? 0) })),
    ),
    heldCount: rows.filter((e) => heldAmount(e) > 0).length,
    counts,
  };
}
