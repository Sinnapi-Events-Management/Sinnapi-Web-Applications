import { EscrowJourney, Skeleton, StatusChip } from '@sinnapi/ui';
import type { PaymentDetail } from '../../hooks/usePaymentDetail';
import DetailSection from '@/components/detail/DetailSection';

type Props = { detail: PaymentDetail };

/**
 * Where the money is now, for an escrow payment that went through: held,
 * part released (the advance), or released to the vendor, each step with its
 * amount and the next release date. The shared `EscrowJourney`, so it reads
 * exactly as on the booking page.
 *
 * Draws nothing for a failed or pending try (the hook does not load an
 * escrow for those) or a payment that is not an escrow payment.
 */
export default function PaymentMoneySection({ detail }: Props) {
  const { escrow, escrowLoading } = detail;

  if (escrowLoading) {
    return (
      <DetailSection title="Where your money is">
        <Skeleton variant="rounded" height={96} />
      </DetailSection>
    );
  }
  if (!escrow) return null;

  return (
    <DetailSection
      title="Where your money is"
      action={<StatusChip status={escrow.status} domain="clientEscrow" />}
    >
      <EscrowJourney
        status={escrow.status}
        currency={escrow.currency ?? 'UGX'}
        grossAmount={escrow.gross_amount}
        advanceAmount={escrow.advance_amount}
        balanceAmount={escrow.balance_amount}
        advanceDueAt={escrow.advance_release_due_at}
        autoReleaseAt={escrow.auto_release_due_at}
      />
    </DetailSection>
  );
}
