import { Box, EscrowProgress, StatusChip, Typography, type DataTableColumn } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { EscrowModel } from '@/lib/types';
import EscrowPaidAmount from '../components/atoms/EscrowPaidAmount';
import NextStepCell from '../components/molecules/NextStepCell';
import { bookingOf, vendorName } from './escrowState';

/**
 * Columns for the client's escrow list (from `md`; phones get cards). Each
 * answers one question: who, how much (and how much is still held), how far
 * along, what happens next, and the status in plain words. The full
 * four-step journey, the fee breakdown and "Report a problem" live in the
 * details modal a row opens.
 */
export const escrowColumns = (
  onConfirm: (e: EscrowModel) => void,
): DataTableColumn<EscrowModel>[] => [
  {
    field: 'vendor',
    headerName: 'Vendor',
    render: (e) => {
      const b = bookingOf(e);
      return (
        <Box sx={{ minWidth: 0, maxWidth: 260 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {vendorName(e)}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="p">
            {[b?.reference_no, b?.event_date && `Event ${formatDate(b.event_date)}`]
              .filter(Boolean)
              .join(' · ') || '—'}
          </Typography>
        </Box>
      );
    },
  },
  {
    field: 'gross_amount',
    headerName: 'You paid',
    align: 'right',
    sortable: true,
    render: (e) => <EscrowPaidAmount escrow={e} />,
  },
  {
    field: 'progress',
    headerName: 'Progress',
    width: 170,
    render: (e) => <EscrowProgress status={e.status} />,
  },
  {
    field: 'next',
    headerName: 'Next step',
    render: (e) => <NextStepCell escrow={e} onConfirm={onConfirm} />,
  },
  {
    field: 'created_at',
    headerName: 'Paid on',
    sortable: true,
    render: (e) => (
      <Typography variant="body2" noWrap>
        {formatDate(e.created_at)}
      </Typography>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    render: (e) => <StatusChip status={e.status} domain="clientEscrow" />,
  },
];
