import { Box, formatAmount, Typography } from '@sinnapi/ui';
import type { EscrowModel } from '@/lib/types';
import { currencyOf, heldAmount } from '../../schema';

type Props = { escrow: EscrowModel; align?: 'left' | 'right' };

/**
 * What the client paid, with how much of it Sinnapi still holds under it, so
 * "where is my money" is answered in the row itself. A refund is struck
 * through: that money came back.
 */
export default function EscrowPaidAmount({ escrow: e, align = 'right' }: Props) {
  const held = heldAmount(e);
  const refunded = e.status === 'refunded';
  const unpaid = e.status === 'initiated' || e.status === 'failed';

  return (
    // A span, not a div: phone cards render this inside a heading element.
    <Box component="span" sx={{ display: 'block', textAlign: align, minWidth: 0 }}>
      <Typography
        variant="body2"
        component="span"
        sx={{
          display: 'block',
          fontWeight: unpaid ? 500 : 700,
          color: unpaid ? 'text.disabled' : 'text.primary',
          textDecoration: refunded ? 'line-through' : 'none',
          fontVariantNumeric: 'lining-nums tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {formatAmount(e.gross_amount, currencyOf(e))}
      </Typography>
      <Typography
        variant="caption"
        color="text.secondary"
        component="span"
        sx={{ display: 'block', whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums' }}
      >
        {unpaid
          ? 'Not charged'
          : held > 0
            ? `${formatAmount(held, currencyOf(e))} held`
            : refunded
              ? 'Returned to you'
              : 'Nothing held'}
      </Typography>
    </Box>
  );
}
