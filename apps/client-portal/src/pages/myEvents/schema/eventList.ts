import type { MyEventBudgetModel, MyEventModel } from '@/lib/types';

/**
 * How the My Events collection is split, ordered and summarised. Pure
 * functions only, so the rules can be read (and tested) without the page.
 *
 * TABS (user's rule, 2026-12-20)
 *   upcoming — not closed, and dated today or later OR not dated yet
 *   past     — not closed, dated before today
 *   closed   — closed or archived, whatever the date
 */

export type EventTab = 'upcoming' | 'past' | 'closed';

export const EVENT_TABS: { value: EventTab; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'closed', label: 'Closed' },
];

export const DEFAULT_TAB: EventTab = 'upcoming';

export type EventSort = 'date' | 'newest' | 'budget' | 'title';

export const EVENT_SORT_OPTIONS: { value: EventSort; label: string }[] = [
  { value: 'date', label: 'Event date' },
  { value: 'newest', label: 'Recently posted' },
  { value: 'budget', label: 'Largest budget' },
  { value: 'title', label: 'Name (A–Z)' },
];

export const DEFAULT_SORT: EventSort = 'date';

const CLOSED_STATUSES = new Set(['closed', 'archived']);

export const isClosedStatus = (status: string) => CLOSED_STATUSES.has(status);

/** Today as `YYYY-MM-DD` in the viewer's own time zone. */
export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Which tab an event belongs to. `event_date` is a Postgres `date`, so it
 * arrives as `YYYY-MM-DD` and compares correctly as a string — no Date parsing,
 * and no midnight-UTC shift moving an event into yesterday.
 */
export function eventTab(
  event: Pick<MyEventModel, 'status' | 'event_date'>,
  today: string,
): EventTab {
  if (isClosedStatus(event.status)) return 'closed';
  if (event.event_date && event.event_date < today) return 'past';
  return 'upcoming';
}

/** Whole days from `today` to `date`, both `YYYY-MM-DD`. Negative when past. */
export function daysUntil(date: string, today: string): number {
  const ms = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
  const base = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  return Math.round((ms - base) / 86_400_000);
}

export type Countdown = {
  label: string;
  /** How loud the tag should be: today/this week stand out, the rest is quiet. */
  tone: 'now' | 'soon' | 'later' | 'past' | 'none';
};

/** "Today", "Tomorrow", "In 5 days", "In 3 weeks", "2 days ago", "No date yet". */
export function countdown(date: string | null, today: string): Countdown {
  if (!date) return { label: 'No date yet', tone: 'none' };
  const n = daysUntil(date, today);
  if (n === 0) return { label: 'Today', tone: 'now' };
  if (n === 1) return { label: 'Tomorrow', tone: 'now' };
  if (n > 1 && n <= 7) return { label: `In ${n} days`, tone: 'soon' };
  if (n > 7 && n < 60) {
    const w = Math.round(n / 7);
    return { label: `In ${w} week${w === 1 ? '' : 's'}`, tone: 'later' };
  }
  if (n >= 60) {
    const mo = Math.round(n / 30);
    return { label: `In ${mo} months`, tone: 'later' };
  }
  const ago = -n;
  if (ago === 1) return { label: 'Yesterday', tone: 'past' };
  if (ago < 30) return { label: `${ago} days ago`, tone: 'past' };
  const mo = Math.max(1, Math.round(ago / 30));
  return { label: `${mo} month${mo === 1 ? '' : 's'} ago`, tone: 'past' };
}

/** The budget figure an event is sorted and summed by: the ceiling, else the floor. */
export function statedBudget(
  event: Pick<MyEventModel, 'budget_min' | 'budget_max'>,
): number | null {
  const v = event.budget_max ?? event.budget_min;
  return v == null ? null : Number(v);
}

/** Case- and accent-insensitive match on title, location and occasion. */
export function matchesSearch(event: MyEventModel, term: string): boolean {
  const q = normalise(term);
  if (!q) return true;
  return [event.title, event.location, event.event_type?.name]
    .filter(Boolean)
    .some((field) => normalise(field as string).includes(q));
}

const normalise = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Orders one tab. "Event date" reads naturally per tab: upcoming soonest
 * first (undated last, they still need a date), past most recent first.
 */
export function sortEvents(events: MyEventModel[], sort: EventSort, tab: EventTab): MyEventModel[] {
  const out = [...events];
  const byCreated = (a: MyEventModel, b: MyEventModel) => b.created_at.localeCompare(a.created_at);

  switch (sort) {
    case 'newest':
      return out.sort(byCreated);
    case 'title':
      return out.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    case 'budget':
      // No FX conversion anywhere on this page (user's rule), so amounts are
      // only compared within one currency; currencies are grouped A–Z.
      return out.sort(
        (a, b) =>
          (a.currency ?? '').localeCompare(b.currency ?? '') ||
          (statedBudget(b) ?? -1) - (statedBudget(a) ?? -1) ||
          byCreated(a, b),
      );
    case 'date':
    default: {
      const desc = tab !== 'upcoming';
      return out.sort((a, b) => {
        if (!a.event_date && !b.event_date) return byCreated(a, b);
        if (!a.event_date) return 1;
        if (!b.event_date) return -1;
        const cmp = a.event_date.localeCompare(b.event_date);
        return desc ? -cmp : cmp;
      });
    }
  }
}

export type MoneyByCurrency = { currency: string; amount: number }[];

export type EventsSummary = {
  upcomingCount: number;
  /** The soonest dated upcoming event, for the "Next" pill. */
  next: MyEventModel | null;
  /** Stated budgets across open (not closed) events, one entry per currency, largest first. */
  budget: MoneyByCurrency;
  /** Committed (confirmed bookings) across the same events, per currency. */
  committed: MoneyByCurrency;
  /** Distinct vendor relationships across open events (summed per event). */
  vendorCount: number;
  /** Budget lines nobody has been booked for yet, across open events. */
  openLines: number;
  totalLines: number;
};

/**
 * The strip above the tabs. Money is per currency with no FX conversion — the
 * same rule as the Dashboard (user's choice): "UGX 25M · USD 3,000".
 *
 * Closed events are left out: the strip is about what is still being planned,
 * and a closed event's budget is not money the client still has to place.
 */
export function summarise(
  events: MyEventModel[],
  budgets: Map<string, MyEventBudgetModel> | undefined,
  today: string,
): EventsSummary {
  const open = events.filter((e) => !isClosedStatus(e.status));
  const upcoming = open.filter((e) => eventTab(e, today) === 'upcoming');
  const next =
    sortEvents(
      upcoming.filter((e) => e.event_date),
      'date',
      'upcoming',
    )[0] ?? null;

  const budget = new Map<string, number>();
  const committed = new Map<string, number>();
  let vendorCount = 0;
  let openLines = 0;
  let totalLines = 0;

  for (const e of open) {
    const roll = budgets?.get(e.id);
    // Prefer the rollup (already restated in the event's currency); fall back
    // to the row so the strip has figures before the second read lands.
    const currency = roll?.currency ?? e.currency ?? 'UGX';
    const stated = roll?.budget_amount ?? statedBudget(e);
    if (stated != null) budget.set(currency, (budget.get(currency) ?? 0) + Number(stated));
    if (roll) {
      committed.set(currency, (committed.get(currency) ?? 0) + Number(roll.committed_amount ?? 0));
      vendorCount += roll.vendor_count ?? 0;
      openLines += roll.open_requirement_count ?? 0;
      totalLines += roll.requirement_count ?? 0;
    }
  }

  const toList = (m: Map<string, number>) =>
    [...m.entries()]
      .map(([currency, amount]) => ({ currency, amount }))
      .sort((a, b) => b.amount - a.amount);

  return {
    upcomingCount: upcoming.length,
    next,
    budget: toList(budget),
    committed: toList(committed),
    vendorCount,
    openLines,
    totalLines,
  };
}
