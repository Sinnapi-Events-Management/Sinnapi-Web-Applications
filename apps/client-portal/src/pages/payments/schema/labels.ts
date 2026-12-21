import type { StatusTabOption } from '@sinnapi/ui';
import type { PaymentListModel, PaymentTallyModel } from '@/lib/types';

/**
 * Words for the payment enums. `titleize` turned `mtn_momo` into "Mtn Momo"
 * and `paypal` into "Paypal"; these are the names people see on their phone
 * and on the provider's own page.
 */
const METHOD: Record<string, string> = {
  card: 'Card',
  mtn_momo: 'MTN MoMo',
  airtel_money: 'Airtel Money',
};
const PROVIDER: Record<string, string> = { pesapal: 'Pesapal', paypal: 'PayPal' };
const PURPOSE: Record<string, string> = {
  escrow_funding: 'Escrow payment',
  booking_direct: 'Booking payment',
  subscription: 'Subscription',
};

export const methodLabel = (v: string | null) => (v ? (METHOD[v] ?? v) : '—');
export const providerLabel = (v: string | null) => (v ? (PROVIDER[v] ?? v) : '');
export const purposeLabel = (v: string) => PURPOSE[v] ?? v;

/** Who the payment went to, or what it was for when there is no vendor. */
export const payeeName = (p: PaymentListModel) =>
  p.bookings?.vendors?.business_name ?? purposeLabel(p.purpose);

/** When money moved, or when the attempt was started if it never did. */
export const paymentDate = (p: PaymentListModel) => p.paid_at ?? p.created_at;

/** A failed or pending attempt: no money has left the client's account. */
export const isUncharged = (status: string) =>
  status === 'failed' || status === 'pending' || status === 'processing';

// ---------- Tabs ----------

export type PaymentTab = 'all' | 'succeeded' | 'pending' | 'failed' | 'refunded';

/** The `payment_status` values each tab covers. */
export const TAB_STATUSES: Record<PaymentTab, string[]> = {
  all: [],
  succeeded: ['succeeded'],
  pending: ['pending', 'processing'],
  failed: ['failed'],
  refunded: ['refunded', 'partially_refunded'],
};

const TAB_LABELS: Record<PaymentTab, string> = {
  all: 'All',
  succeeded: 'Succeeded',
  pending: 'Pending',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const isPaymentTab = (v: string | null): v is PaymentTab => !!v && v in TAB_STATUSES;
export const tabLabel = (tab: PaymentTab) => TAB_LABELS[tab];

// ---------- Summary ----------

export type PaymentSummary = {
  /** Money that succeeded, one entry per currency, largest count first. */
  paid: { currency: string; amount: number; count: number }[];
  counts: Record<PaymentTab, number>;
};

export function summarize(rows: PaymentTallyModel[]): PaymentSummary {
  const counts = { all: rows.length, succeeded: 0, pending: 0, failed: 0, refunded: 0 };
  const paid = new Map<string, { currency: string; amount: number; count: number }>();

  for (const r of rows) {
    const tab = (Object.keys(TAB_STATUSES) as PaymentTab[]).find(
      (t) => t !== 'all' && TAB_STATUSES[t].includes(r.status),
    );
    if (tab) counts[tab] += 1;
    if (r.status === 'succeeded') {
      const cur = r.currency ?? 'UGX';
      const entry = paid.get(cur) ?? { currency: cur, amount: 0, count: 0 };
      entry.amount += Number(r.amount ?? 0);
      entry.count += 1;
      paid.set(cur, entry);
    }
  }

  return { paid: [...paid.values()].sort((a, b) => b.count - a.count), counts };
}

export function tabOptions(
  counts: Record<PaymentTab, number> | undefined,
): StatusTabOption<PaymentTab>[] {
  return (Object.keys(TAB_LABELS) as PaymentTab[]).map((value) => ({
    value,
    label: TAB_LABELS[value],
    count: counts?.[value],
  }));
}
