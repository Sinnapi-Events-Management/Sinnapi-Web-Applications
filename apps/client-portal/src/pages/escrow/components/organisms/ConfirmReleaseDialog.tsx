import { Box, ConfirmDialog, formatAmount } from '@sinnapi/ui';
import type { EscrowModel } from '@/lib/types';
import { currencyOf, releasedAmount, vendorName } from '../../schema';

type Props = {
  escrow: EscrowModel | null;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * The last check before the rest of the money goes to the vendor. Names the
 * vendor and the amount, because "are you sure?" on its own asks the client
 * to remember which row they tapped.
 */
export default function ConfirmReleaseDialog({ escrow, busy, error, onConfirm, onCancel }: Props) {
  // What the vendor is still owed: the agreed price less anything already sent.
  const remaining = escrow
    ? Math.max(Number(escrow.agreed_amount ?? 0) - releasedAmount(escrow), 0)
    : 0;

  return (
    <ConfirmDialog
      open={escrow != null}
      title="Confirm the service was delivered?"
      description={
        escrow && (
          <>
            Sinnapi will then send the remaining {formatAmount(remaining, currencyOf(escrow))} to{' '}
            {vendorName(escrow)}. Only confirm if you are happy with the work: once it is sent, it
            cannot be taken back.
            {error && (
              <Box component="span" sx={{ display: 'block', mt: 1.5, color: 'error.main' }}>
                {error}
              </Box>
            )}
          </>
        )
      }
      confirmLabel="Yes, release payment"
      cancelLabel="Not yet"
      loading={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
