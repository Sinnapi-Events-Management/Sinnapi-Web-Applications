import type { QueryClient } from '@tanstack/react-query';

/**
 * Every cache that shows an event's own row or its budget rollup.
 *
 * One list, because each write used to pick its own subset: the terms dialog
 * refreshed `my-events` but not `my-event-budgets`, so a budget saved there
 * left the card's meter showing the old figure until a reload. Prefix keys,
 * so the owner-scoped `['my-events', uid]` and per-id keys all match.
 */
export function invalidateEventCaches(qc: QueryClient) {
  for (const key of [
    'my-events',
    'my-event',
    'my-event-budgets',
    'event-budget',
    'dashboard-counts',
  ]) {
    qc.invalidateQueries({ queryKey: [key] });
  }
}
