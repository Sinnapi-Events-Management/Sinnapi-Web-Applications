import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress } from '@sinnapi/ui';
import { BackButton, EmptyState, StickyActionBar } from '@sinnapi/ui/router';
import { DocumentStatusChip, InvoicePreview, formatDocumentDate } from '@sinnapi/ui/documents';
import DocumentHero from '@/components/documents/DocumentHero';
import DocumentDetailLayout from '@/components/documents/DocumentDetailLayout';
import InvoiceSummaryCard from './components/organisms/InvoiceSummaryCard';
import { useInvoiceDetail } from './hooks/useInvoiceDetail';

/**
 * `/invoices/:id` — an invoice a vendor sent this client (redesigned
 * 2026-12-20, user's choices: a slim header, the paper, and a sticky summary
 * rail; a sticky pay bar on phones).
 *
 *   header   which invoice, from whom, its one status chip
 *   paper    the invoice exactly as it prints (shared with the vendor and the PDF)
 *   rail     amount due, due date in words, the next step, PDF / call / message
 *
 * Composition only: `useInvoiceDetail` owns the read and every decision.
 */
export default function InvoiceDetail() {
  const { row, view, derived, isLoading, errorMessage, download } = useInvoiceDetail();

  return (
    <>
      <Box sx={{ mb: 2 }}>
        <BackButton fallback="/invoices" label="All invoices" />
      </Box>
      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      {!isLoading && !errorMessage && (!row || !view || !derived) && (
        <EmptyState title="Invoice not found" ctaLabel="Back to invoices" ctaHref="/invoices" />
      )}
      {row && view && derived && (
        <>
          <DocumentHero
            kind="Invoice"
            documentNo={row.document_no}
            vendorName={view.vendor.business_name}
            logoUrl={view.vendor.logo_url}
            status={<DocumentStatusChip kind="invoice" status={derived.display} size="medium" />}
            context={[view.title, `Issued ${formatDocumentDate(view.issueDate)}`]}
          />
          <DocumentDetailLayout
            paper={<InvoicePreview invoice={view} fluid />}
            rail={
              <InvoiceSummaryCard row={row} view={view} derived={derived} download={download} />
            }
          />
          {derived.next === 'pay' && derived.payHref ? (
            <StickyActionBar label={derived.balance.label} value={derived.balance.value}>
              <Button component={RouterLink} to={derived.payHref} variant="contained">
                Pay now
              </Button>
            </StickyActionBar>
          ) : derived.next !== 'void' ? (
            <StickyActionBar
              label={derived.next === 'direct' ? derived.balance.label : undefined}
              value={derived.next === 'direct' ? derived.balance.value : undefined}
            >
              <Button
                variant="outlined"
                onClick={download.run}
                disabled={download.busy}
                fullWidth={derived.next !== 'direct'}
              >
                {download.busy ? 'Preparing…' : 'Download PDF'}
              </Button>
            </StickyActionBar>
          ) : null}
        </>
      )}
    </>
  );
}
