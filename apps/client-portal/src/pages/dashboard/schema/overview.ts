import { bucketLabel, type TrendPoint } from '@sinnapi/ui/analytics';
import type {
  ClientDashboardOverviewModel,
  DashboardAttentionModel,
  DashboardKpisModel,
} from '@/lib/types';

/**
 * Pure mappers from the overview payload to what each panel draws. No React,
 * no formatting of money (that stays in the components, through the shared
 * `formatAmount`), so every rule here can be read — and tested — on its own.
 */

// ---------- Greeting ----------

export function greeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function firstName(fullName: string | null | undefined): string | null {
  const first = fullName?.trim().split(/\s+/)[0];
  return first || null;
}

// ---------- Currencies ----------

/**
 * Every currency the client has money in on this dashboard, most-used first.
 * Charts show one currency at a time (never a converted sum), so this is the
 * list the currency switch offers; the first entry is the default.
 */
export function dashboardCurrencies(data: ClientDashboardOverviewModel | undefined): string[] {
  if (!data) return [];
  const totals = new Map<string, number>();
  const add = (currency: string, amount: number) =>
    totals.set(currency, (totals.get(currency) ?? 0) + Number(amount || 0));

  data.kpis.paid.forEach((row) => add(row.currency, row.amount));
  data.spend_trend.forEach((series) =>
    series.points.forEach((point) => add(series.currency, point.amount)),
  );
  data.spend_by_category.forEach((row) => add(row.currency, row.amount));

  return [...totals.entries()]
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([currency]) => currency);
}

// ---------- KPIs ----------

/**
 * The "Paid" tile's period-over-period change, or null when one would mislead.
 *
 * Only compared when exactly one currency is involved across both windows: a
 * percentage over two currencies is a conversion in disguise, which the
 * per-currency rule forbids. Also null when the previous window was zero — a
 * jump from nothing has no meaningful percentage.
 */
export function paidDelta(kpis: DashboardKpisModel): number | null {
  const currencies = new Set([
    ...kpis.paid.map((row) => row.currency),
    ...kpis.paid_previous_only.map((row) => row.currency),
  ]);
  if (currencies.size !== 1) return null;
  const now = kpis.paid[0]?.amount ?? 0;
  const previous = kpis.paid[0]?.previous ?? kpis.paid_previous_only[0]?.previous ?? 0;
  if (previous <= 0) return null;
  return (now - previous) / previous;
}

// ---------- Needs your attention ----------

export type AttentionKind = 'payment' | 'quote' | 'wrapUp' | 'review';

export type AttentionItem = {
  kind: AttentionKind;
  title: string;
  detail: string;
  to: string;
  /** Overdue money is the one item that is genuinely urgent. */
  urgent: boolean;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The client's to-do list, in the order they should act on it: money with a
 * deadline, then decisions a vendor is waiting on, then bookings that need
 * closing off, then reviews. A single item deep-links to its record; several
 * land on the list that holds them all.
 */
export function attentionItems(
  attention: DashboardAttentionModel,
  formatDue: (iso: string) => string,
): AttentionItem[] {
  const items: AttentionItem[] = [];
  const { payments_due: due, quotes_to_review: quotes, wrap_up: wrap } = attention;

  if (due.count > 0) {
    items.push({
      kind: 'payment',
      title:
        due.overdue > 0
          ? `${plural(due.overdue, 'payment')} overdue`
          : `${plural(due.count, 'payment')} to make`,
      detail: due.next_due_at
        ? `${due.overdue > 0 ? 'Was due' : 'Next due'} ${formatDue(due.next_due_at)}`
        : 'Pay to secure your booking',
      to: due.count === 1 && due.booking_id ? `/bookings/${due.booking_id}` : '/bookings',
      urgent: due.overdue > 0,
    });
  }

  if (quotes.count > 0) {
    items.push({
      kind: 'quote',
      title: `${plural(quotes.count, 'quote')} to review`,
      detail: 'Vendors are waiting for your answer',
      to:
        quotes.count === 1 && quotes.quotation_id
          ? `/quotations/${quotes.quotation_id}`
          : '/quotations',
      urgent: false,
    });
  }

  if (wrap.count > 0) {
    items.push({
      kind: 'wrapUp',
      title: `${plural(wrap.count, 'booking')} to check`,
      detail: 'The date has passed — confirm how it went',
      to: wrap.count === 1 && wrap.booking_id ? `/bookings/${wrap.booking_id}` : '/bookings',
      urgent: false,
    });
  }

  if (attention.reviews_to_leave.count > 0) {
    items.push({
      kind: 'review',
      title: `${plural(attention.reviews_to_leave.count, 'review')} to leave`,
      detail: 'Help other clients choose',
      to: '/reviews',
      urgent: false,
    });
  }

  return items;
}

// ---------- Charts ----------

/** One currency's spend series, labelled for the chosen bucket size. */
export function trendPoints(
  data: ClientDashboardOverviewModel | undefined,
  currency: string | null,
  unit: 'day' | 'week' | 'month',
): TrendPoint[] {
  const series = data?.spend_trend.find((s) => s.currency === currency);
  if (!series) return [];
  return series.points.map((point) => ({
    bucket: bucketLabel(point.bucket, unit),
    amount: Number(point.amount) || 0,
  }));
}

export type CategoryRow = { name: string; amount: number; share: number };

const MAX_CATEGORIES = 5;

/**
 * One currency's spend by category, largest first, each with its share of the
 * total. Past five, the tail folds into "Other" so the list stays short.
 */
export function categoryRows(
  data: ClientDashboardOverviewModel | undefined,
  currency: string | null,
): CategoryRow[] {
  const rows = (data?.spend_by_category ?? [])
    .filter((row) => row.currency === currency && Number(row.amount) > 0)
    .map((row) => ({ name: row.category, amount: Number(row.amount) }))
    .sort((a, b) => b.amount - a.amount);

  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (total <= 0) return [];

  const head = rows.slice(0, MAX_CATEGORIES);
  const rest = rows.slice(MAX_CATEGORIES).reduce((sum, row) => sum + row.amount, 0);
  if (rest > 0) head.push({ name: 'Other', amount: rest });
  return head.map((row) => ({ ...row, share: row.amount / total }));
}

// ---------- Dates ----------

/** Whole days from `today` (YYYY-MM-DD, Kampala) to a date. */
export function daysUntil(date: string, today: string): number {
  const ms = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function countdownLabel(days: number): string {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return `In ${Math.round(days / 30)} months`;
}
