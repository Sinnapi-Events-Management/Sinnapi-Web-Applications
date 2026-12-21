import { Box, CopyableCode, formatAmount, Stack, StatusChip, Typography } from '@sinnapi/ui';
import FactRow from '@/components/detail/FactRow';
import { formatDate } from '@/lib/config';
import type { EscrowModel } from '@/lib/types';
import { bookingOf, currencyOf, heldAmount, releasedAmount } from '../../schema';

type Props = { escrow: EscrowModel };

/**
 * The escrow in the modal's summary slot (the right rail from `md`): what the
 * client paid, then where that money is now — still held, already sent — and
 * the booking it belongs to. The same frame as the Payments details.
 */
export default function EscrowSummaryRail({ escrow: e }: Props) {
  const cur = currencyOf(e);
  const b = bookingOf(e);
  const unpaid = e.status === 'initiated' || e.status === 'failed';

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          You paid
        </Typography>
        <Typography
          component="p"
          sx={{
            fontSize: { xs: '1.75rem', sm: '2rem' },
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
            fontVariantNumeric: 'lining-nums tabular-nums',
            color: unpaid ? 'text.disabled' : 'text.primary',
            textDecoration: e.status === 'refunded' ? 'line-through' : 'none',
            overflowWrap: 'anywhere',
          }}
        >
          {formatAmount(e.gross_amount, cur)}
        </Typography>
        <Box sx={{ mt: 1 }}>
          <StatusChip status={e.status} domain="clientEscrow" />
        </Box>
      </Box>

      <Box component="dl" sx={{ m: 0, borderTop: 1, borderColor: 'divider' }}>
        <FactRow label="Held by Sinnapi">{formatAmount(heldAmount(e), cur)}</FactRow>
        <FactRow label="Sent to vendor">{formatAmount(releasedAmount(e), cur)}</FactRow>
        <FactRow label="Booking">
          <CopyableCode value={b?.reference_no ?? null} label="booking code" maxChars={14} />
        </FactRow>
        {b?.event_date && <FactRow label="Event">{formatDate(b.event_date)}</FactRow>}
        <FactRow label="Paid on">{formatDate(e.created_at)}</FactRow>
      </Box>
    </Stack>
  );
}
