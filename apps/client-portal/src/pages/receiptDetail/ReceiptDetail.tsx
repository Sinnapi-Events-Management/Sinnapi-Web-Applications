import { Alert, Box, CircularProgress } from '@sinnapi/ui';
import { BackButton, EmptyState } from '@sinnapi/ui/router';
import { DocumentStatusChip, ReceiptPreview, formatDocumentDate } from '@sinnapi/ui/documents';
import DocumentHero from '@/components/documents/DocumentHero';
import DocumentDetailLayout from '@/components/documents/DocumentDetailLayout';
import ReceiptSummaryCard from './components/organisms/ReceiptSummaryCard';
import { useReceiptDetail } from './hooks/useReceiptDetail';

/**
 * `/receipts/:id` — a vendor's confirmation of a payment from this client
 * (redesigned 2026-12-20 in the invoice page's frame: slim header, the paper,
 * a sticky summary rail). No sticky phone bar: a receipt has nothing to pay,
 * and the summary already comes first on a phone.
 */
export default function ReceiptDetail() {
  const { row, view, isLoading, errorMessage, download } = useReceiptDetail();

  return (
    <>
      <Box sx={{ mb: 2 }}>
        <BackButton fallback="/invoices?tab=receipts" label="All receipts" />
      </Box>
      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      {!isLoading && !errorMessage && (!row || !view) && (
        <EmptyState
          title="Receipt not found"
          ctaLabel="Back to receipts"
          ctaHref="/invoices?tab=receipts"
        />
      )}
      {row && view && (
        <>
          <DocumentHero
            kind="Receipt"
            documentNo={view.documentNo}
            vendorName={view.vendor.business_name}
            logoUrl={view.vendor.logo_url}
            status={<DocumentStatusChip kind="receipt" status={view.status} size="medium" />}
            context={[view.description, `Paid ${formatDocumentDate(view.paymentDate)}`]}
          />
          <DocumentDetailLayout
            paper={<ReceiptPreview receipt={view} fluid />}
            rail={<ReceiptSummaryCard row={row} view={view} download={download} />}
          />
        </>
      )}
    </>
  );
}
