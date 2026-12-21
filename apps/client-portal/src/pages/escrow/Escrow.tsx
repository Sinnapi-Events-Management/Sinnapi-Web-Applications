import { Alert, DataTable, PageTitle, Stack } from '@sinnapi/ui';
import { EmptyState } from '@sinnapi/ui/router';
import { useEscrow } from './hooks/useEscrow';
import { escrowColumns } from './schema';
import EscrowSummary from './components/organisms/EscrowSummary';
import EscrowToolbar from './components/organisms/EscrowToolbar';
import EscrowDetailDialog from './components/organisms/EscrowDetailDialog';
import ConfirmReleaseDialog from './components/organisms/ConfirmReleaseDialog';
import EscrowRowCard from './components/molecules/EscrowRowCard';

/**
 * Escrow (redesigned 2026-12-20, user's choices): where the client's money
 * is, at a glance. A summary strip (held, sent to vendors, refunded, needs
 * you), status tabs with search and export, then the list: a table with clear
 * row lines from `md`, tappable cards on phones. A row opens the full journey
 * and fee breakdown in a modal; "Confirm delivered" sits on the row only when
 * it is the client's move.
 *
 * Layout only: `useEscrow` owns the URL state, the reads, the realtime
 * refresh and the export.
 */
export default function Escrow() {
  const page = useEscrow();
  const columns = escrowColumns(page.release.ask);

  return (
    <>
      <PageTitle
        title="Escrow"
        subtitle="Money you have paid to Sinnapi, and where it is on its way to your vendors."
      />

      {!page.isLoading && !page.error && !page.hasAny ? (
        <EmptyState
          title="No escrow yet"
          description="When you pay for a booking through Sinnapi, we hold the money safely here and show you every step until your vendor is paid."
          ctaLabel="View bookings"
          ctaHref="/bookings"
        />
      ) : (
        <Stack spacing={{ xs: 2.5, md: 3 }}>
          <EscrowSummary
            summary={page.summary}
            loading={page.summaryLoading}
            activeTab={page.tab}
            onPickTab={page.setTab}
          />

          <div>
            <EscrowToolbar
              tabs={page.tabs}
              tab={page.tab}
              onTab={page.setTab}
              loadingCounts={page.summaryLoading}
              search={page.search}
              onExport={(format) => void page.exportEscrow(format)}
              exporting={page.exporting}
              canExport={page.total > 0}
            />

            {page.error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {page.error instanceof Error ? page.error.message : 'Failed to load your escrow.'}
              </Alert>
            )}
            {page.exportError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={page.dismissExportError}>
                {page.exportError}
              </Alert>
            )}

            <DataTable
              columns={columns}
              rows={page.rows}
              getRowId={(e) => e.id}
              rowCount={page.total}
              loading={page.isLoading}
              onRowClick={page.open}
              renderCard={(e) => (
                <EscrowRowCard escrow={e} onOpen={page.open} onConfirm={page.release.ask} />
              )}
              minWidth={960}
              pageSizeOptions={[10, 25, 50]}
              emptyMessage={
                <EmptyState
                  embedded
                  title={
                    page.tab === 'needs_you' && !page.search.query
                      ? 'Nothing needs you'
                      : 'No escrow matches'
                  }
                  description={
                    page.tab === 'needs_you' && !page.search.query
                      ? 'When a vendor marks your booking as done, it shows here for you to confirm.'
                      : 'Try a different search, or clear the filters to see all your escrow.'
                  }
                  ctaLabel="Clear search and filters"
                  onCta={page.clearFilters}
                />
              }
              {...page.table.controls}
            />
          </div>
        </Stack>
      )}

      <EscrowDetailDialog
        escrow={page.selected}
        onClose={page.close}
        onConfirm={page.release.ask}
      />
      <ConfirmReleaseDialog
        escrow={page.release.target}
        busy={page.release.busy}
        error={page.release.error}
        onConfirm={() => void page.release.confirm()}
        onCancel={page.release.cancel}
      />
    </>
  );
}
