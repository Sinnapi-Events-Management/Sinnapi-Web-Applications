import { useCallback, useMemo, useState } from 'react';
import { useMyEvents as useMyEventsQuery, useMyEventBudgets } from '@/hooks/queries';
import type { MyEventModel } from '@/lib/types';
import {
  EVENT_TABS,
  eventTab,
  matchesSearch,
  sortEvents,
  summarise,
  todayKey,
  type EventTab,
} from '../schema';
import { useEventListView } from './useEventListView';
import { useEventFormDrawer } from './useEventFormDrawer';
import { closeToggleKind, useEventLifecycle } from './useEventLifecycle';

/** What a card can ask the page to do. One object, so cards stay presentational. */
export type EventCardActions = {
  onEdit: (event: MyEventModel) => void;
  onToggleClosed: (event: MyEventModel) => void;
  onDelete: (event: MyEventModel) => void;
  onPaymentTerms: (event: MyEventModel) => void;
};

/**
 * The My Events page: the client's events, the view over them, and every
 * dialog a card can open.
 *
 * Two reads, joined by id. The events come from the table and the budgets
 * from an RPC that rolls up bookings and quotations, so they cannot be one
 * query, but each is one round trip for the whole collection. The page does
 * not wait for the budgets: `isLoading` follows the events alone, and each
 * meter fills in when its figures land.
 *
 * Dialogs live here, not in each card: only one is ever open, and a page of
 * twenty cards should not be twenty mounted forms. The terms dialog holds an
 * id rather than a snapshot so it follows the event when a refetch lands.
 */
export function useMyEvents() {
  const { data, isLoading, error } = useMyEventsQuery();
  const budgets = useMyEventBudgets();
  const view = useEventListView();
  const drawer = useEventFormDrawer();
  const lifecycle = useEventLifecycle();
  const [termsId, setTermsId] = useState<string | null>(null);

  const rows = useMemo(() => data ?? [], [data]);
  // Recomputed per render on purpose: a page left open past midnight should
  // move yesterday's event to Past on the next refetch without a reload.
  const today = todayKey();

  const byTab = useMemo(() => {
    const groups: Record<EventTab, MyEventModel[]> = { upcoming: [], past: [], closed: [] };
    for (const e of rows) groups[eventTab(e, today)].push(e);
    return groups;
  }, [rows, today]);

  const visible = useMemo(
    () =>
      sortEvents(
        byTab[view.tab].filter((e) => matchesSearch(e, view.query)),
        view.sort,
        view.tab,
      ),
    [byTab, view.tab, view.query, view.sort],
  );

  const tabs = useMemo(
    () => EVENT_TABS.map((t) => ({ ...t, count: byTab[t.value].length })),
    [byTab],
  );

  const summary = useMemo(() => summarise(rows, budgets.data, today), [rows, budgets.data, today]);

  const { ask } = lifecycle;
  const { openEdit } = drawer;
  const actions: EventCardActions = {
    onEdit: openEdit,
    onToggleClosed: useCallback(
      (e: MyEventModel) => ask({ kind: closeToggleKind(e), event: e }),
      [ask],
    ),
    onDelete: useCallback((e: MyEventModel) => ask({ kind: 'delete', event: e }), [ask]),
    onPaymentTerms: useCallback((e: MyEventModel) => setTermsId(e.id), []),
  };

  const editing = drawer.mode?.kind === 'edit' ? drawer.mode.event : null;

  return {
    isLoading,
    error,
    /** True once the client has posted anything at all (drives the first-run state). */
    hasAny: rows.length > 0,
    today,
    view,
    tabs,
    visible,
    summary,
    budgets: budgets.data,
    budgetsLoading: budgets.isLoading,
    actions,
    drawer,
    /** The event being edited, as the list has it now (the cover follows this). */
    liveEditEvent: editing ? (rows.find((e) => e.id === editing.id) ?? editing) : null,
    lifecycle,
    terms: {
      event: termsId ? (rows.find((e) => e.id === termsId) ?? null) : null,
      close: () => setTermsId(null),
    },
  };
}
