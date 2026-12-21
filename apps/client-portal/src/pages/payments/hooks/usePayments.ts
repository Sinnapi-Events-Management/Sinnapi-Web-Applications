import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LIST_TIMING, titleizeStatus, useTableState } from '@sinnapi/ui';
import { useSearchTerm } from '@sinnapi/ui/router';
import { exportTables, type ExportFormat } from '@sinnapi/ui/export';
import {
  fetchPayments,
  usePaymentTally,
  usePayments as usePaymentsQuery,
  type PaymentListFilters,
} from '@/hooks/queries';
import { useAuth } from '@/auth/AuthProvider';
import { formatDateTime } from '@/lib/config';
import type { PaymentListModel } from '@/lib/types';
import {
  isPaymentTab,
  methodLabel,
  payeeName,
  providerLabel,
  purposeLabel,
  summarize,
  TAB_STATUSES,
  tabLabel,
  tabOptions,
  type PaymentTab,
} from '../schema';

/** The most rows one export pulls. A client's history is far shorter. */
const EXPORT_LIMIT = 1000;

/**
 * The Payments page: the status tab and search (both in the URL, so a
 * filtered view survives a refresh or a shared link), the server-paginated
 * list, the summary, the open payment and the export.
 */
export function usePayments() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('status');
  const tab: PaymentTab = isPaymentTab(rawTab) ? rawTab : 'all';

  const setTab = useCallback(
    (next: PaymentTab) =>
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

  const filters = useMemo<PaymentListFilters>(
    () => ({
      ...(TAB_STATUSES[tab].length ? { statuses: TAB_STATUSES[tab].join(',') } : {}),
      ...(search.query ? { q: search.query } : {}),
    }),
    [tab, search.query],
  );

  const table = useTableState({
    sort: { field: 'created_at', direction: 'desc' },
    filters: filters as Record<string, string | undefined>,
    throttleMs: LIST_TIMING.pageThrottleMs,
  });
  const list = usePaymentsQuery(table.params, filters);
  const tally = usePaymentTally();
  const summary = useMemo(() => (tally.data ? summarize(tally.data) : undefined), [tally.data]);

  const [selected, setSelected] = useState<PaymentListModel | null>(null);

  const isFiltered = tab !== 'all' || !!search.query;
  const clearFilters = useCallback(() => {
    search.clear();
    setTab('all');
  }, [search, setTab]);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportPayments = useCallback(
    async (format: ExportFormat) => {
      if (!user) return;
      setExporting(true);
      setExportError(null);
      try {
        // Everything the current tab and search match, not just this page.
        const { rows } = await fetchPayments(
          user.id,
          { page: 0, pageSize: EXPORT_LIMIT, sort: table.params.sort },
          filters,
        );
        await exportTables(
          format,
          [
            {
              name: 'Payments',
              columns: [
                'Date',
                'Paid to',
                'For',
                'Booking',
                'Method',
                'Reference',
                'Currency',
                'Amount',
                'Status',
              ],
              rows: rows.map((p) => [
                formatDateTime(p.paid_at ?? p.created_at),
                payeeName(p),
                purposeLabel(p.purpose),
                p.bookings?.reference_no ?? '',
                [methodLabel(p.provider_method), providerLabel(p.provider)]
                  .filter(Boolean)
                  .join(' via '),
                p.provider_ref ?? '',
                p.currency ?? '',
                Number(p.amount ?? 0),
                titleizeStatus(p.status),
              ]),
            },
          ],
          {
            title: 'Payment history',
            period: [
              tab === 'all' ? 'All payments' : tabLabel(tab),
              search.query && `“${search.query}”`,
            ]
              .filter(Boolean)
              .join(' · '),
          },
        );
      } catch (e) {
        setExportError(e instanceof Error ? e.message : 'Could not export your payments.');
      } finally {
        setExporting(false);
      }
    },
    [user, table.params.sort, filters, tab, search.query],
  );

  return {
    rows: list.data?.rows ?? [],
    total: list.data?.total ?? 0,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    error: list.error ?? tally.error,
    table,
    tab,
    setTab,
    tabs: tabOptions(summary?.counts),
    search,
    isFiltered,
    clearFilters,
    summary,
    summaryLoading: tally.isLoading,
    selected,
    open: setSelected,
    close: () => setSelected(null),
    exportPayments,
    exporting,
    exportError,
    dismissExportError: () => setExportError(null),
  };
}
