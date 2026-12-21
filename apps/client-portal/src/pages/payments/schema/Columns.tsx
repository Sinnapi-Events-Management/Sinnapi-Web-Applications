import { Box, CopyableCode, type DataTableColumn, StatusChip, Typography } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { PaymentListModel } from '@/lib/types';
import PaymentAmount from '../components/atoms/PaymentAmount';
import { methodLabel, payeeName, paymentDate, providerLabel, purposeLabel } from './labels';

/**
 * Columns for the client's payment history (desktop; phones get cards).
 *
 * "Paid to" leads because it is the one thing the old table never said: who
 * the money was for. Purpose and booking code ride under it, so the six
 * columns of the old table become six that each answer something.
 *
 * The date column shows when money actually moved (`paid_at`), falling back to
 * when the payment was raised for ones still pending. Sorting is on
 * `created_at`, which every row has — ordering by a column that is null for
 * pending payments would scatter them to one end regardless of direction.
 *
 * Reference is the payment provider's own id (Pesapal tracking id, PayPal
 * order id): what support or the provider asks for when a payment is queried.
 * Shortened on screen, copied whole. "—" for payments that never reached a
 * provider.
 */
export const paymentColumns: DataTableColumn<PaymentListModel>[] = [
  {
    field: 'payee',
    headerName: 'Paid to',
    render: (p) => (
      <Box sx={{ minWidth: 0, maxWidth: 280 }}>
        <Typography
          variant="body2"
          fontWeight={600}
          noWrap
          color={p.status === 'failed' ? 'text.secondary' : 'text.primary'}
        >
          {payeeName(p)}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="p">
          {[purposeLabel(p.purpose), p.bookings?.reference_no].filter(Boolean).join(' · ')}
        </Typography>
      </Box>
    ),
  },
  {
    field: 'created_at',
    headerName: 'Date',
    sortable: true,
    render: (p) => (
      <Typography variant="body2" noWrap>
        {formatDate(paymentDate(p))}
      </Typography>
    ),
  },
  {
    field: 'provider_method',
    headerName: 'Method',
    render: (p) => (
      <Box>
        <Typography variant="body2" noWrap>
          {methodLabel(p.provider_method)}
        </Typography>
        {p.provider && (
          <Typography variant="caption" color="text.secondary" noWrap component="p">
            via {providerLabel(p.provider)}
          </Typography>
        )}
      </Box>
    ),
  },
  {
    field: 'provider_ref',
    headerName: 'Reference',
    render: (p) => <CopyableCode value={p.provider_ref} label="payment reference" maxChars={10} />,
  },
  {
    field: 'amount',
    headerName: 'Amount',
    align: 'right',
    sortable: true,
    render: (p) => <PaymentAmount amount={p.amount} currency={p.currency} status={p.status} />,
  },
  {
    field: 'status',
    headerName: 'Status',
    sortable: true,
    render: (p) => <StatusChip status={p.status} />,
  },
];
