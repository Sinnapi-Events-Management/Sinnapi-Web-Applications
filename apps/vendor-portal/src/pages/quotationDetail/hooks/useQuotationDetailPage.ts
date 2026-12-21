import { useCallback, useEffect, useMemo, useState } from 'react';
import { FEATURES } from '@sinnapi/utils/constants';
import { quotationMilestones, quotationPaymentState } from '@sinnapi/ui';
import { useUrlTab } from '@sinnapi/ui/router';
import { useVendorBookingEscrow } from '@/hooks/queries';
import { formatDate } from '@/lib/config';
import { daysFromToday } from '@/lib/bookingCopy';
import { isQuoteExpired } from '@/lib/quoteCopy';
import { quotationToFormValues } from '@/components/quotation/schema';
import { QUOTATION_TABS } from '../schema';
import { quoteNextStep } from '../utils/quoteNextStep';
import { useQuotationActions } from './useQuotationActions';
import { useQuotationBooking } from './useQuotationBooking';
import { useQuotationDetail } from './useQuotationDetail';
import { useQuotationFeedback } from './useQuotationFeedback';
import { useQuotationConversation } from './useQuotationConversation';
import { useQuotationPdf } from './useQuotationPdf';

/** Scroll targets: the record panel ("Message client") and the package order ("Review the order"). */
export const QUOTATION_ACTIVITY_ANCHOR = 'quotation-activity';
export const PACKAGE_ORDER_ANCHOR = 'package-order';

function scrollTo(id: string) {
  requestAnimationFrame(() =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  );
}

/**
 * Everything the vendor's quotation page composes (redesign 2026-12-20, the
 * same layout as the client's page).
 *
 * The page's own state is the open record tab (history / messages), kept in
 * the URL, plus whether the quote builder is open. `useQuotationDetail` owns
 * the reads and every derived figure.
 *
 * ONE INSTANCE EACH, BECAUSE SEVERAL PARTS SHARE THEM:
 *   actions  Withdraw. The summary card triggers it, with one confirmation
 *            dialog and one busy flag.
 *   booking  The summary, the stepper and the next step all read the stage.
 *   next     What to do now (`quoteNextStep`). The summary card and the phone
 *            bar both render its main button, so they cannot disagree.
 *   builder  Opened from either of those two; mounted once by the page.
 */
export function useQuotationDetailPage() {
  const detail = useQuotationDetail();
  const { quotation: q } = detail;
  const { tab, setTab } = useUrlTab(QUOTATION_TABS);

  useEffect(() => {
    if (!FEATURES.clientVendorMessaging && tab === 'messages') setTab('history');
  }, [tab, setTab]);

  const feedback = useQuotationFeedback(q);
  const actions = useQuotationActions(q);
  const booking = useQuotationBooking(q);
  const pdf = useQuotationPdf(detail);
  const conversation = useQuotationConversation(q?.client_id, {
    isActive: tab === 'messages',
  });

  // The escrow behind the booking, for the Paid step. Held at 'none' until the
  // read lands, so the step does not flash "Waiting for payment" before ticking.
  const made = booking.booking;
  const { data: escrow, isLoading: isEscrowLoading } = useVendorBookingEscrow(
    made && made.payment_type !== 'direct' ? made.id : undefined,
  );
  const payment = quotationPaymentState({
    hasLiveBooking: booking.stage === 'booked' && !(isEscrowLoading && !made?.payment_settled_at),
    paymentType: made?.payment_type,
    paymentSettledAt: made?.payment_settled_at,
    escrowStatus: escrow?.status,
  });

  const isLapsed = q ? isQuoteExpired(q.status, q.valid_until) : false;

  const progress = useMemo(
    () =>
      q
        ? quotationMilestones({
            viewer: 'vendor',
            quotationStatus: q.status,
            quoteOrigin: q.quote_origin,
            wasSent: Boolean(q.sent_at),
            isLapsed,
            bookingStage: booking.stage,
            bookingStatus: made?.status ?? null,
            payment,
          })
        : [],
    [q, isLapsed, booking.stage, made?.status, payment],
  );

  // The client's note is shown only while it is still the live word: a
  // `revised` quote whose request has since been answered is not re-quoted.
  const liveFeedback = feedback?.isOutstanding || q?.status !== 'revised' ? feedback : null;

  const next = q
    ? quoteNextStep({
        status: q.status,
        quoteOrigin: q.quote_origin,
        isLapsed,
        validUntilLabel: q.valid_until ? formatDate(q.valid_until) : null,
        daysLeft: daysFromToday(q.valid_until),
        clientNote: liveFeedback?.reason ?? null,
        bookingStage: booking.stage,
        bookingId: made?.id ?? null,
        bookingStatus: made?.status ?? null,
        payment,
        canWithdraw: actions.actions.some((a) => a.action === 'withdraw'),
      })
    : null;

  // ── The quote builder ────────────────────────────────────────────────
  const [isBuilding, setBuilding] = useState(false);
  const primary = next?.primary ?? null;
  const builderPrefill = useMemo(
    () =>
      q && primary?.kind === 'build' && primary.prefill
        ? quotationToFormValues(q, detail.items)
        : undefined,
    [primary, q, detail.items],
  );

  /** Run the main button: open the builder, or scroll to the package order. Links navigate themselves. */
  const runPrimary = useCallback(() => {
    if (primary?.kind === 'build') setBuilding(true);
    else if (primary?.kind === 'review') scrollTo(PACKAGE_ORDER_ANCHOR);
  }, [primary]);

  /** Make sure the thread exists, then show it without leaving the page. */
  const messageClient = useCallback(async () => {
    await conversation.open();
    setTab('messages');
    scrollTo(QUOTATION_ACTIVITY_ANCHOR);
  }, [conversation, setTab]);

  return {
    ...detail,
    isLapsed,
    tab,
    setTab,
    feedback: liveFeedback,
    actions,
    booking,
    payment,
    progress,
    next,
    builder: {
      isOpen: isBuilding && primary?.kind === 'build',
      title: primary?.kind === 'build' ? primary.title : '',
      prefill: builderPrefill,
      close: () => setBuilding(false),
    },
    runPrimary,
    conversation,
    messageClient,
    pdf,
  };
}
