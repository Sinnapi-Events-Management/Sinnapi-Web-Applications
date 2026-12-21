import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { titleizeStatus, useTableState } from '@sinnapi/ui';
import { useRealtimeRefresh } from '@sinnapi/ui/data';
import { useSearchTerm } from '@sinnapi/ui/router';
import { exportTables, type ExportFormat } from '@sinnapi/ui/export';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/lib/config';
import { useEscrow as useEscrowQuery, useEscrowRefunds } from '@/hooks/queries';
import {
  bookingOf,
  compareBy,
  currencyOf,
  heldAmount,
  isEscrowTab,
  matchesSearch,
  nextStep,
  releasedAmount,
  summarize,
  tabLabel,
  tabOf,
  tabOptions,
  vendorName,
  type EscrowTab,
} from '../schema';
import { useConfirmRelease } from './useConfirmRelease';

/**
 * The Escrow page: tab and search (in the URL, so a filtered view survives a
 * refresh or a shared link), the summary, the list, the open escrow, the
 * confirm-release flow and the export.
 *
 * A client has one escrow per booking, so the whole list is read once and
 * filtered, sorted and paged in memory: tab counts and totals are then exact
 * without a counts RPC. Subscribed rather than polled — funding, advance
 * releases and admin approvals all land server-side.
 */
export function useEscrow() {
  const qc = useQueryClient();
  const list = useEscrowQuery();
  const refunds = useEscrowRefunds();
  const all = useMemo(() => list.data ?? [], [list.data]);

  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['escrow'] });
  }, [qc]);
  useRealtimeRefresh({
    client: supabase,
    channel: 'client-escrow-list',
    onChange: refresh,
    watch: ESCROW_WATCH,
  });

  // ---- tab + search (URL) ----
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('status');
  const tab: EscrowTab = isEscrowTab(rawTab) ? rawTab : 'all';
  const setTab = useCallback(
    (next: EscrowTab) =>
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === 'all') params.delete('status');
          else params.set('status', next);
          return params;
        },
        { replace: true },
      ),
    [setSearchParams],
  );
  const search = useSearchTerm({ minLength: 2 });

  const table = useTableState({
    pageSize: 10,
    sort: { field: 'created_at', direction: 'desc' },
    // A tab or search change sends the pager back to page one.
    filters: { tab, q: search.query || undefined } as Record<string, string | undefined>,
  });
  const { page, pageSize, sortModel } = table.controls;

  const filtered = useMemo(() => {
    const rows = all.filter(
      (e) => (tab === 'all' || tabOf(e) === tab) && matchesSearch(e, search.query ?? ''),
    );
    return sortModel ? [...rows].sort(compareBy(sortModel.field, sortModel.direction)) : rows;
  }, [all, tab, search.query, sortModel]);
  const rows = useMemo(
    () => filtered.slice(page * pageSize, page * pageSize + pageSize),
    [filtered, page, pageSize],
  );

  const summary = useMemo(
    () => (list.data ? summarize(list.data, refunds.data ?? []) : undefined),
    [list.data, refunds.data],
  );

  // ---- open escrow: kept by id, so a realtime refresh updates the modal ----
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(
    () => (selectedId ? (all.find((e) => e.id === selectedId) ?? null) : null),
    [all, selectedId],
  );

  const isFiltered = tab !== 'all' || !!search.query;
  const clearFilters = useCallback(() => {
    search.clear();
    setTab('all');
  }, [search, setTab]);

  const release = useConfirmRelease();

  // ---- export: everything the tab and search match, not just this page ----
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportEscrow = useCallback(
    async (format: ExportFormat) => {
      setExporting(true);
      setExportError(null);
      try {
        await exportTables(
          format,
          [
            {
              name: 'Escrow',
              columns: [
                'Paid on',
                'Vendor',
                'Booking',
                'Event date',
                'Currency',
                'You paid',
                'Vendor gets',
                'Sinnapi service fee',
                'Processing fee',
                'Still held',
                'Sent to vendor',
                'Status',
                'Next step',
              ],
              rows: filtered.map((e) => [
                formatDate(e.created_at),
                vendorName(e),
                bookingOf(e)?.reference_no ?? '',
                bookingOf(e)?.event_date ? formatDate(bookingOf(e)!.event_date) : '',
                currencyOf(e),
                Number(e.gross_amount ?? 0),
                Number(e.agreed_amount ?? 0),
                Number(e.commission_amount ?? 0),
                Number(e.psp_fee_amount ?? 0),
                heldAmount(e),
                releasedAmount(e),
                titleizeStatus(e.status, 'clientEscrow'),
                nextStep(e),
              ]),
            },
          ],
          {
            title: 'Escrow',
            period: [
              tab === 'all' ? 'All escrow' : tabLabel(tab),
              search.query && `“${search.query}”`,
            ]
              .filter(Boolean)
              .join(' · '),
          },
        );
      } catch (err) {
        setExportError(err instanceof Error ? err.message : 'Could not export your escrow.');
      } finally {
        setExporting(false);
      }
    },
    [filtered, tab, search.query],
  );

  return {
    rows,
    total: filtered.length,
    hasAny: all.length > 0,
    isLoading: list.isLoading,
    error: list.error ?? refunds.error,
    table,
    tab,
    setTab,
    tabs: tabOptions(summary?.counts),
    search,
    isFiltered,
    clearFilters,
    summary,
    summaryLoading: list.isLoading || refunds.isLoading,
    selected,
    open: (e: { id: string }) => setSelectedId(e.id),
    close: () => setSelectedId(null),
    release,
    exportEscrow,
    exporting,
    exportError,
    dismissExportError: () => setExportError(null),
  };
}

// Module-level so the identity is stable across renders.
const ESCROW_WATCH = [{ table: 'escrow_transactions' }];
