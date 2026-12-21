import { Alert, DataTable, PageTitle, Stack } from '@sinnapi/ui';
import { EmptyState } from '@sinnapi/ui/router';
import { usePayments } from './hooks/usePayments';
import { paymentColumns } from './schema';
import PaymentsSummary from './components/organisms/PaymentsSummary';
import PaymentsToolbar from './components/organisms/PaymentsToolbar';
import PaymentDetailDialog from './components/organisms/PaymentDetailDialog';
import PaymentCard from './components/molecules/PaymentCard';

/**
 * Payment history (redesigned 2026-12-20, user's choices): a summary strip,
 * then status tabs with search and export, over the list — a table with clear
 * row lines from `md`, tappable cards on phones. A row opens the details in a
 * modal. Failed tries stay in the list but are muted, so money that moved
 * stands out.
 *
 * Layout only: `usePayments` owns the URL state, the reads and the export.
 */
export default function Payments() {
  const page = usePayments();

  return (
    <>
      <PageTitle title="Payments" subtitle="Every payment you have made, and where it went." />

      <Stack spacing={{ xs: 2.5, md: 3 }}>
        <PaymentsSummary
          summary={page.summary}
          loading={page.summaryLoading}
          activeTab={page.tab}
          onPickTab={page.setTab}
        />

        <div>
          <PaymentsToolbar
            tabs={page.tabs}
            tab={page.tab}
            onTab={page.setTab}
            loadingCounts={page.summaryLoading}
            search={page.search}
            onExport={(format) => void page.exportPayments(format)}
            exporting={page.exporting}
            canExport={page.total > 0}
          />

          {page.error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {page.error instanceof Error ? page.error.message : 'Failed to load payments.'}
            </Alert>
          )}
          {page.exportError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={page.dismissExportError}>
              {page.exportError}
            </Alert>
          )}

          <DataTable
            columns={paymentColumns}
            rows={page.rows}
            getRowId={(p) => p.id}
            rowCount={page.total}
            loading={page.isLoading || page.isFetching}
            onRowClick={page.open}
            renderCard={(p) => <PaymentCard payment={p} onOpen={page.open} />}
            minWidth={820}
            emptyMessage={
              page.isFiltered ? (
                <EmptyState
                  embedded
                  title="No payments match"
                  description="Try a different search, or clear the filters to see every payment."
                  ctaLabel="Clear search and filters"
                  onCta={page.clearFilters}
                />
              ) : (
                <EmptyState
                  embedded
                  title="No payments yet"
                  description="When you pay for a booking, it shows here with its status and reference."
                  ctaLabel="View bookings"
                  ctaHref="/bookings"
                />
              )
            }
            {...page.table.controls}
          />
        </div>
      </Stack>

      <PaymentDetailDialog payment={page.selected} onClose={page.close} />
    </>
  );
}
