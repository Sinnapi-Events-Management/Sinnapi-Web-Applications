import { Alert } from '@sinnapi/ui';
import type { EscrowModel } from '@/lib/types';
import { isFrozen, needsYou } from '../../schema';

type Props = { escrow: EscrowModel };

/**
 * One line at the top of the details for any escrow that is not simply moving
 * along: it needs the client, it is frozen, it was refunded, or it was never
 * paid. Healthy escrows get nothing; the journey below says enough.
 */
export default function EscrowStatusNote({ escrow: e }: Props) {
  if (needsYou(e)) {
    return (
      <Alert severity="success">
        Your vendor has marked this booking as done. If you are happy with the service, confirm it
        so they receive the rest of their payment.
      </Alert>
    );
  }
  if (e.status === 'refunded' || e.status === 'partially_refunded') {
    return (
      <Alert severity="info">
        {e.status === 'refunded'
          ? 'This payment was refunded to you.'
          : 'Part of this payment was refunded to you.'}
      </Alert>
    );
  }
  if (e.status === 'initiated' || e.status === 'failed') {
    return (
      <Alert severity="warning">
        {e.failure_reason
          ? `Your payment did not go through: ${e.failure_reason}. `
          : 'Your payment did not go through. '}
        No money left your account. Open the booking to try again.
      </Alert>
    );
  }
  if (isFrozen(e)) {
    return (
      <Alert severity="info">
        Your money is on hold while our team reviews the problem raised on this booking. Nothing is
        released until it is resolved.
      </Alert>
    );
  }
  return null;
}
