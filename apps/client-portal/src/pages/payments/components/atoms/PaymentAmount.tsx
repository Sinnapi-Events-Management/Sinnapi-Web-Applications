import { Box, Typography } from '@sinnapi/ui';
import { formatMoney } from '@/lib/config';

type Props = {
  amount: number | null;
  currency: string | null;
  status: string;
  align?: 'left' | 'right';
};

/**
 * The amount of one payment. A failed try is muted and says "Not charged"
 * under it (the user's choice, 2026-12-20): it stays in the list, but the
 * eye goes to money that actually moved. A refund is struck through, because
 * the money came back.
 */
export default function PaymentAmount({ amount, currency, status, align = 'right' }: Props) {
  const failed = status === 'failed';
  const refunded = status === 'refunded';

  return (
    <Box sx={{ textAlign: align }}>
      <Typography
        variant="body2"
        component="span"
        sx={{
          display: 'block',
          fontWeight: failed ? 500 : 700,
          color: failed ? 'text.disabled' : 'text.primary',
          textDecoration: refunded ? 'line-through' : 'none',
          fontVariantNumeric: 'lining-nums tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {formatMoney(amount, currency)}
      </Typography>
      {failed && (
        <Typography
          variant="caption"
          color="text.disabled"
          component="span"
          sx={{ display: 'block' }}
        >
          Not charged
        </Typography>
      )}
    </Box>
  );
}
