import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Button, Stack } from '@sinnapi/ui';
import { CheckoutDialogFrame, describePaymentFailure } from '@sinnapi/ui/payments';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { formatDateTime, formatMoney } from '@/lib/config';
import MessageVendorButton from '@/components/vendor/MessageVendorButton';
import type { PaymentListModel } from '@/lib/types';
import { usePaymentDetail } from '../../hooks/usePaymentDetail';
import { payeeName, paymentDate } from '../../schema';
import PaymentVendorSection from '../molecules/PaymentVendorSection';
import PaymentBookingSection from '../molecules/PaymentBookingSection';
import PaymentMoneySection from '../molecules/PaymentMoneySection';
import PaymentSummaryRail from '../molecules/PaymentSummaryRail';

type Props = { payment: PaymentListModel | null; onClose: () => void };

/**
 * Everything about one payment, in a modal over a backdrop (the user's
 * choice over a drawer, 2026-12-20).
 *
 * It reuses the payments kit's `CheckoutDialogFrame`, the modal the client
 * paid in, so the payment is described in the same frame it was made in.
 * From `md`: who and what on the left (vendor, booking, where the money is),
 * the payment and its buttons in the rail on the right. Below `md`: one
 * column with the buttons pinned at the bottom, and below `sm` full screen.
 *
 * There is no "View receipt" link: vendor receipts are not tied to a
 * payment row, so there is nothing to link to honestly.
 */
export default function PaymentDetailDialog({ payment, onClose }: Props) {
  // Keep the last payment on screen while the dialog fades out; clearing it
  // the moment `payment` goes null would blank the modal mid-animation.
  const [shown, setShown] = useState(payment);
  if (payment && payment !== shown) setShown(payment);

  const p = payment ?? shown;
  const detail = usePaymentDetail(p);
  if (!p) return null;

  return (
    <CheckoutDialogFrame
      open={payment != null}
      onClose={onClose}
      title="Payment details"
      subtitle={`${payeeName(p)} · ${formatDateTime(paymentDate(p))}`}
      summary={<PaymentSummaryRail payment={p} />}
      footerTotal={{ label: 'Amount', amount: formatMoney(p.amount, p.currency) }}
      actions={<Actions payment={p} vendorId={detail.vendorId} onClose={onClose} />}
    >
      <StatusNote payment={p} />
      {p.booking_id ? (
        <>
          <PaymentVendorSection detail={detail} fallbackName={payeeName(p)} />
          <PaymentBookingSection detail={detail} />
          <PaymentMoneySection detail={detail} />
        </>
      ) : (
        <Alert severity="info">This payment is not linked to a booking.</Alert>
      )}
    </CheckoutDialogFrame>
  );
}

/** Open booking leads; messaging the vendor sits under it. */
function Actions({
  payment: p,
  vendorId,
  onClose,
}: {
  payment: PaymentListModel;
  vendorId: string | null;
  onClose: () => void;
}) {
  if (!p.booking_id) {
    return (
      <Button variant="outlined" color="inherit" fullWidth onClick={onClose}>
        Close
      </Button>
    );
  }
  return (
    <Stack spacing={1}>
      <Button
        component={RouterLink}
        to={`/bookings/${p.booking_id}`}
        variant="contained"
        size="large"
        disableElevation
        fullWidth
        endIcon={<ArrowForwardIcon />}
      >
        Open booking
      </Button>
      {/* Opens this vendor's own thread (find-or-create, so never a duplicate),
          not the inbox. Disabled for the moment the booking is still loading;
          hidden when vendor messaging is switched off. */}
      <MessageVendorButton vendorId={vendorId} />
    </Stack>
  );
}

/** One line of context for any status that is not a plain success. */
function StatusNote({ payment: p }: { payment: PaymentListModel }) {
  if (p.status === 'failed' || p.status === 'refunded' || p.status === 'partially_refunded') {
    return (
      <Alert severity={p.status === 'failed' ? 'error' : 'info'}>
        {describePaymentFailure(p.status, p.failure_reason)}
      </Alert>
    );
  }
  if (p.status === 'pending' || p.status === 'processing') {
    return (
      <Alert severity="warning">
        We are waiting for the payment provider to confirm this payment. This usually takes a few
        minutes; check back shortly.
      </Alert>
    );
  }
  return null;
}
