import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CopyButton,
  Divider,
  Link,
  Stack,
  Typography,
} from '@sinnapi/ui';
import { formatDocumentMoney, type InvoiceRow, type InvoiceView } from '@sinnapi/ui/documents';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DocumentContactActions from '@/components/documents/DocumentContactActions';
import type { InvoiceDetailState, InvoiceNextStep } from '../../hooks/useInvoiceDetail';
import type { DueTone } from '../../schema/dueWording';

type Props = {
  row: InvoiceRow;
  view: InvoiceView;
  derived: NonNullable<InvoiceDetailState['derived']>;
  download: InvoiceDetailState['download'];
};

const DUE_COLOR: Record<DueTone, string> = {
  overdue: 'error.main',
  soon: 'warning.main',
  later: 'text.secondary',
};

const NUM = { fontVariantNumeric: 'lining-nums tabular-nums' } as const;

function FigureRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="baseline">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} sx={{ ...NUM, whiteSpace: 'nowrap' }}>
        {value}
      </Typography>
    </Stack>
  );
}

/** The big figure's caption. */
function amountLabel(next: InvoiceNextStep, overpaid: boolean): string {
  if (next === 'void') return 'Cancelled invoice';
  if (overpaid) return 'You overpaid by';
  if (next === 'paid' || next === 'settled') return 'Paid in full';
  return 'Amount due';
}

/**
 * What is owed, by when, and the one thing to do about it (redesign
 * 2026-12-20, user's choice: a sticky pay rail like the quotation page).
 *
 * WHY. The old card repeated the status in a second chip (red, while the paper
 * stamp was orange), restated the balance the paper already shows twice, and
 * explained "pay directly using the instructions on the invoice" without the
 * instructions. The card now carries those instructions with a Copy button, so
 * a client paying by mobile money never has to retype a number off the paper.
 *
 * The Pay button is hidden below `md`: the sticky bottom bar carries it there,
 * and two identical buttons on one phone screen read as two different actions.
 */
export default function InvoiceSummaryCard({ row, view, derived, download }: Props) {
  const { balance, next, due, payHref } = derived;
  const vendor = view.vendor.business_name;
  const done = next === 'paid' || next === 'settled';
  const figure =
    done && !balance.overpaid ? formatDocumentMoney(view.total, view.currency) : balance.value;

  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
      <Stack spacing={2}>
        {/* ── The figure ───────────────────────────────────────────── */}
        <Box>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            {amountLabel(next, balance.overpaid)}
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
              ...(next === 'void' && { color: 'text.disabled', textDecoration: 'line-through' }),
            }}
          >
            {figure}
          </Typography>
          {due && (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }}>
              <Box
                aria-hidden
                sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: DUE_COLOR[due.tone] }}
              />
              <Typography
                variant="body2"
                sx={{
                  ...NUM,
                  color: due.tone === 'later' ? 'text.secondary' : DUE_COLOR[due.tone],
                  fontWeight: due.tone === 'later' ? 400 : 600,
                }}
              >
                {due.text}
              </Typography>
            </Stack>
          )}
          {done && !balance.overpaid && (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }}>
              <CheckCircleRoundedIcon fontSize="small" sx={{ color: 'success.main' }} />
              <Typography variant="body2" color="success.main" fontWeight={600}>
                {next === 'paid' ? 'Paid through Sinnapi' : 'Nothing left to pay'}
              </Typography>
            </Stack>
          )}
        </Box>

        {/* ── How the figure is made up, when part is already paid ──── */}
        {view.amountPaid > 0 && next !== 'void' && (
          <Stack spacing={0.75}>
            <FigureRow
              label="Invoice total"
              value={formatDocumentMoney(view.total, view.currency)}
            />
            <FigureRow
              label="Paid so far"
              value={formatDocumentMoney(view.amountPaid, view.currency)}
            />
          </Stack>
        )}

        {/* ── The next step ──────────────────────────────────────────── */}
        {next === 'void' && (
          <Alert severity="warning">
            {vendor} cancelled this invoice{row.void_reason ? `: ${row.void_reason}` : '.'} You do
            not need to pay it.
          </Alert>
        )}
        {balance.overpaid && next !== 'void' && (
          <Alert severity="info">
            You have paid more than this invoice. Message or call {vendor} to arrange a refund or
            credit.
          </Alert>
        )}
        {next === 'pay' && payHref && (
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Button component={RouterLink} to={payHref} variant="contained" size="large" fullWidth>
              Pay through Sinnapi
            </Button>
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }}>
              <LockOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                You pay securely from your booking.
              </Typography>
            </Stack>
          </Box>
        )}
        {next === 'direct' && (
          <Box
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'action.hover',
              p: 1.5,
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
              <Typography variant="subtitle2" fontWeight={700}>
                How to pay {vendor}
              </Typography>
              {view.paymentInstructions && (
                <CopyButton
                  value={view.paymentInstructions}
                  label="payment details"
                  variant="text"
                  size="small"
                />
              )}
            </Stack>
            <Typography
              variant="body2"
              sx={{ mt: 0.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere', ...NUM }}
            >
              {view.paymentInstructions ?? `Ask ${vendor} how they would like to be paid.`}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              You pay {vendor} directly. They confirm it with a receipt, which appears in{' '}
              <Link component={RouterLink} to="/invoices?tab=receipts" underline="hover">
                Receipts
              </Link>
              .
            </Typography>
          </Box>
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
