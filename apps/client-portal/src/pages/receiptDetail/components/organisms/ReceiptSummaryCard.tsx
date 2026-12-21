import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Card, CopyButton, Divider, Stack, Typography } from '@sinnapi/ui';
import {
  RECEIPT_METHOD_LABELS,
  balanceLine,
  formatDocumentDate,
  formatDocumentMoney,
  type ReceiptRow,
  type ReceiptView,
} from '@sinnapi/ui/documents';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import DocumentContactActions from '@/components/documents/DocumentContactActions';
import type { ReceiptDetailState } from '../../hooks/useReceiptDetail';

type Props = {
  row: ReceiptRow;
  view: ReceiptView;
  download: ReceiptDetailState['download'];
};

const NUM = { fontVariantNumeric: 'lining-nums tabular-nums' } as const;

function FactRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="center">
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Box sx={{ minWidth: 0, textAlign: 'right', typography: 'body2', fontWeight: 600, ...NUM }}>
        {value}
      </Box>
    </Stack>
  );
}

/**
 * The receipt's summary beside the paper (redesign 2026-12-20): the amount the
 * vendor confirmed, when and how it was paid, and — for a receipt against an
 * invoice — what is still owed on that invoice, with a link back to it.
 */
export default function ReceiptSummaryCard({ row, view, download }: Props) {
  const isVoid = view.status === 'void';
  const vendor = view.vendor.business_name;
  const after =
    view.balanceAfter !== null
      ? balanceLine(view.balanceAfter, view.currency, 'Still to pay')
      : null;
  const cleared = view.invoice && view.balanceAfter !== null && view.balanceAfter === 0;

  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            {isVoid ? 'Cancelled receipt' : 'Amount received'}
          </Typography>
          <Typography
            component="p"
            variant="h4"
            fontWeight={700}
            sx={{
              ...NUM,
              lineHeight: 1.15,
              fontSize: { xs: '1.75rem', sm: '2rem' },
              overflowWrap: 'anywhere',
              ...(isVoid && { color: 'text.disabled', textDecoration: 'line-through' }),
            }}
          >
            {formatDocumentMoney(view.amount, view.currency)}
          </Typography>
          {!isVoid && (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }}>
              <CheckCircleRoundedIcon fontSize="small" sx={{ color: 'success.main' }} />
              <Typography variant="body2" color="success.main" fontWeight={600}>
                Confirmed by {vendor}
              </Typography>
            </Stack>
          )}
        </Box>

        {isVoid && (
          <Alert severity="warning">
            {vendor} cancelled this receipt{view.voidReason ? `: ${view.voidReason}` : '.'}
          </Alert>
        )}

        <Stack spacing={1}>
          <FactRow label="Paid on" value={formatDocumentDate(view.paymentDate)} />
          <FactRow label="Method" value={RECEIPT_METHOD_LABELS[view.paymentMethod]} />
          {view.paymentReference && (
            <FactRow
              label="Reference"
              value={
                <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                  <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
                    {view.paymentReference}
                  </Box>
                  <CopyButton
                    value={view.paymentReference}
                    label="payment reference"
                    size="small"
                  />
                </Stack>
              }
            />
          )}
          {after && !isVoid && (
            <FactRow
              label={after.label}
              value={
                cleared ? (
                  <Box component="span" sx={{ color: 'success.main' }}>
                    Fully paid
                  </Box>
                ) : (
                  after.value
                )
              }
            />
          )}
        </Stack>

        {row.invoice_id && (
          <Button
            component={RouterLink}
            to={`/invoices/${row.invoice_id}`}
            variant="outlined"
            color="inherit"
            startIcon={<ReceiptLongRoundedIcon />}
            fullWidth
          >
            Open invoice {view.invoice?.documentNo ?? ''}
          </Button>
        )}

        <Divider />

        <DocumentContactActions
          vendorId={row.vendor_id}
          vendorName={vendor}
          phone={view.vendor.phone}
          onDownload={download.run}
          isDownloading={download.busy}
          downloadError={download.error}
        />
      </Stack>
    </Card>
  );
}
