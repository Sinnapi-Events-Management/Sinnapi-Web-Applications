import { useCallback, useEffect, useMemo } from 'react';
import { FEATURES } from '@sinnapi/utils/constants';
import { useUrlTab } from '@sinnapi/ui/router';
import { quotationMilestones, quotationPaymentState } from '@sinnapi/ui';
import { useBookingEscrow } from '@/hooks/queries';
import { QUOTATION_TABS } from '../schema';
import { useQuotationActions } from './useQuotationActions';
import { useQuotationBooking } from './useQuotationBooking';
import { useQuotationDetail } from './useQuotationDetail';
import { useQuotationFeedback } from './useQuotationFeedback';
import { useQuotationConversation } from './useQuotationConversation';
import { useQuotationNextStep } from './useQuotationNextStep';
import { useQuotationPdf } from './useQuotationPdf';

/** The record panel under the quote; "Message vendor" scrolls here. */
export const QUOTATION_ACTIVITY_ANCHOR = 'quotation-activity';

/**
 * Everything the page composes, in one place.
 *
 * The page's own state is the open record tab (history / messages), kept in
 * the URL so a reload or a pasted link lands on the same one.
 * `useQuotationDetail` owns the reads and every derived figure.
 *
 * THREE THINGS ARE ONE INSTANCE HERE BECAUSE SEVERAL PARTS SHARE THEM:
 *   actions  Accept / Request changes / Cancel. The summary card and the
 *            phone's sticky bar both trigger them, and they must share one
 *            confirmation dialog and one busy flag. A second instance would
 *            let a double tap fire two RPCs.
 *   booking  The summary card and the stepper both read the stage, and the
 *            quotations list's `?book=1` shortcut opens the dialog. Two
 *            instances would race to consume that param.
 *   next     What to do next, derived from the two above. The summary card and
 *            the sticky bar render it, so they cannot lead with different
 *            buttons.
 */
export function useQuotationDetailPage() {
  const detail = useQuotationDetail();
  const { tab, setTab } = useUrlTab(QUOTATION_TABS);

  useEffect(() => {
    if (!FEATURES.clientVendorMessaging && tab === 'messages') setTab('history');
  }, [tab, setTab]);

  const feedback = useQuotationFeedback(detail.quotation);
  const actions = useQuotationActions(detail.quotation);
  const booking = useQuotationBooking(detail.quotation, detail.pricing);
  // The escrow behind the booking, for the Paid step. Same query key as the
  // booking page's, so a payment made there refreshes this page too.
  const made = booking.booking;
  const { data: escrow, isLoading: isEscrowLoading } = useBookingEscrow(
    made && made.payment_type !== 'direct' ? made.id : undefined,
  );
  // Held at 'none' (neutral) until the escrow read lands, so the Paid step
  // does not flash "Payment due" before ticking.
  const payment = quotationPaymentState({
    hasLiveBooking: booking.stage === 'booked' && !(isEscrowLoading && !made?.payment_settled_at),
    paymentType: made?.payment_type,
    paymentSettledAt: made?.payment_settled_at,
    escrowStatus: escrow?.status,
  });

  const next = useQuotationNextStep(detail.quotation, actions, booking, payment);
  const pdf = useQuotationPdf(detail);
  const conversation = useQuotationConversation(detail.quotation?.vendor_id, {
    isActive: tab === 'messages',
  });

  const progress = useMemo(
    () =>
      detail.quotation
        ? quotationMilestones({
            viewer: 'client',
            quotationStatus: detail.quotation.status,
            quoteOrigin: detail.quotation.quote_origin,
            wasSent: Boolean(detail.quotation.sent_at),
            isLapsed: detail.isLapsed,
            bookingStage: booking.stage,
            bookingStatus: made?.status ?? null,
            payment,
          })
        : [],
    [detail.quotation, detail.isLapsed, booking.stage, made?.status, payment],
  );

  /**
   * Make sure the thread exists, then show it without leaving the page.
   *
   * The tab switches whatever the RPC returned, because a refusal (a vendor
   * since suspended) is rendered in the message tab. The panel then scrolls
   * into view: the button is in the right rail or the summary, and the thread
   * is further down the main column.
   */
  const messageVendor = useCallback(async () => {
    await conversation.open();
    setTab('messages');
    requestAnimationFrame(() =>
      document
        .getElementById(QUOTATION_ACTIVITY_ANCHOR)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, [conversation, setTab]);

  return {
    ...detail,
    tab,
    setTab,
    feedback,
    actions,
    booking,
    next,
    progress,
    payment,
    conversation,
    messageVendor,
    pdf,
  };
}
