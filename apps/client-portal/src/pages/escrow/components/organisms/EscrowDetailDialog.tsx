import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Button, EscrowJourney, formatAmount, MoneyBreakdown, Stack } from '@sinnapi/ui';
import { CheckoutDialogFrame } from '@sinnapi/ui/payments';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ReportProblemIcon from '@mui/icons-material/ReportProblemOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import DetailSection from '@/components/detail/DetailSection';
import DisputeDialog from '@/components/escrow/components/organisms/DisputeDialog';
import type { EscrowModel } from '@/lib/types';
import { bookingOf, canDispute, currencyOf, needsYou, vendorName } from '../../schema';
import EscrowStatusNote from '../molecules/EscrowStatusNote';
import EscrowSummaryRail from '../molecules/EscrowSummaryRail';

type Props = {
  escrow: EscrowModel | null;
  onClose: () => void;
  onConfirm: (e: EscrowModel) => void;
};

/**
 * Everything about one escrow, in the same modal frame as the Payments
 * details (the payments kit's `CheckoutDialogFrame`): from `md`, the journey
 * and the fee breakdown on the left, what was paid and where it is now in the
 * rail on the right with the buttons; below `md` one column with the buttons
 * pinned, full screen below `sm`.
 *
 * "Report a problem" lives here, as a quiet secondary action (user's choice,
 * 2026-12-20): on the old card it was the main red button on every healthy
 * escrow.
 */
export default function EscrowDetailDialog({ escrow, onClose, onConfirm }: Props) {
  // Keep the last escrow on screen while the dialog fades out.
  const [shown, setShown] = useState(escrow);
  if (escrow && escrow !== shown) setShown(escrow);
  const [disputeOpen, setDisputeOpen] = useState(false);

  const e = escrow ?? shown;
  if (!e) return null;
  const cur = currencyOf(e);
  const code = bookingOf(e)?.reference_no;

  return (
    <CheckoutDialogFrame
      open={escrow != null}
      onClose={onClose}
      title="Escrow details"
      subtitle={[vendorName(e), code && `Booking ${code}`].filter(Boolean).join(' · ')}
      summary={<EscrowSummaryRail escrow={e} />}
      footerTotal={{ label: 'You paid', amount: formatAmount(e.gross_amount, cur) }}
      actions={
        <Stack spacing={1}>
          {needsYou(e) && (
            <Button
              variant="contained"
              color="success"
              size="large"
              disableElevation
              fullWidth
              startIcon={<TaskAltIcon />}
              onClick={() => onConfirm(e)}
            >
              Confirm delivered
            </Button>
          )}
          {e.booking_id && (
            <Button
              component={RouterLink}
              to={`/bookings/${e.booking_id}`}
              variant={needsYou(e) ? 'outlined' : 'contained'}
              size="large"
              disableElevation
              fullWidth
              endIcon={<ArrowForwardIcon />}
            >
              Open booking
            </Button>
          )}
          {canDispute(e) && (
            <Button
              variant="text"
              color="error"
              size="small"
              startIcon={<ReportProblemIcon />}
              onClick={() => setDisputeOpen(true)}
              sx={{ alignSelf: 'center' }}
            >
              Report a problem
            </Button>
          )}
        </Stack>
      }
      overlays={
        <DisputeDialog open={disputeOpen} escrowId={e.id} onClose={() => setDisputeOpen(false)} />
      }
    >
      <EscrowStatusNote escrow={e} />

      <DetailSection title="Where your money is">
        <EscrowJourney
          status={e.status}
          currency={cur}
          grossAmount={e.gross_amount}
          advanceAmount={e.advance_amount}
          balanceAmount={e.balance_amount}
          advanceDueAt={e.advance_released_at ? null : e.advance_release_due_at}
          autoReleaseAt={e.auto_release_due_at}
        />
      </DetailSection>

      {/* The gap between what the client paid and what the vendor gets was
          never explained on the old card (910,800 paid, 400,000 + 400,000 to
          the vendor). The same breakdown as the booking page. */}
      {Number(e.agreed_amount ?? 0) > 0 && (
        <DetailSection title="What you paid">
          <MoneyBreakdown
            dense
            currency={cur}
            lines={[
              { label: 'Agreed with vendor', amount: e.agreed_amount },
              { label: 'Sinnapi service fee', amount: e.commission_amount, additive: true },
              { label: 'Processing fee', amount: e.psp_fee_amount, additive: true },
            ]}
            total={{ label: 'You paid', amount: e.gross_amount }}
            afterTotal={
              Number(e.advance_amount ?? 0) > 0
                ? [
                    { label: 'Advance to vendor', amount: e.advance_amount, muted: true },
                    { label: 'Balance to vendor', amount: e.balance_amount, muted: true },
                  ]
                : undefined
            }
          />
        </DetailSection>
      )}
    </CheckoutDialogFrame>
  );
}
