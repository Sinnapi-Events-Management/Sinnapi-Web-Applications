import { Box, CopyableCode, Stack, StatusChip, Typography } from '@sinnapi/ui';
import FactRow from '@/components/detail/FactRow';
import { formatDateTime, formatMoney } from '@/lib/config';
import type { PaymentListModel } from '@/lib/types';
import { methodLabel, providerLabel, purposeLabel } from '../../schema';

type Props = { payment: PaymentListModel };

/**
 * The payment itself, in the checkout frame's summary slot: the rail on the
 * right from `md`, a tinted card under the details below it. The amount
 * leads, as it did on the checkout the client paid through, then the facts
 * support asks for: method, the provider's reference, and the two times.
 */
export default function PaymentSummaryRail({ payment: p }: Props) {
  const failed = p.status === 'failed';

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          {purposeLabel(p.purpose)}
        </Typography>
        <Typography
          component="p"
          sx={{
            fontSize: { xs: '1.75rem', sm: '2rem' },
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
            fontVariantNumeric: 'lining-nums tabular-nums',
            color: failed ? 'text.disabled' : 'text.primary',
            textDecoration: p.status === 'refunded' ? 'line-through' : 'none',
            overflowWrap: 'anywhere',
          }}
        >
          {formatMoney(p.amount, p.currency)}
        </Typography>
        <Box sx={{ mt: 1 }}>
          <StatusChip status={p.status} />
        </Box>
      </Box>

      <Box component="dl" sx={{ m: 0, borderTop: 1, borderColor: 'divider' }}>
        <FactRow label="Method">
          {methodLabel(p.provider_method)}
          {p.provider ? ` via ${providerLabel(p.provider)}` : ''}
        </FactRow>
        <FactRow label="Reference">
          <CopyableCode value={p.provider_ref} label="payment reference" maxChars={16} />
        </FactRow>
        <FactRow label="Started">{formatDateTime(p.created_at)}</FactRow>
        {p.paid_at && <FactRow label="Paid">{formatDateTime(p.paid_at)}</FactRow>}
      </Box>
    </Stack>
  );
}
