import { FEATURES } from '@sinnapi/utils/constants';
import type { QuotationAction, QuotationActionSpec, QuotationPaymentState } from '@sinnapi/ui';
import type { QuotationDetailModel } from '@/lib/types';
import type { QuotationBookingState } from './useQuotationBooking';
import type { QuotationActionsState } from './useQuotationActions';

export type NextStepTone = 'action' | 'waiting' | 'warning' | 'done' | 'closed';

/** The one button the page leads with. Either a handler or a route. */
export type NextStepPrimary =
  | { kind: 'accept'; label: string; onClick: () => void }
  | { kind: 'book'; label: string; onClick: () => void }
  | { kind: 'open-booking'; label: string; to: string };

export type QuotationNextStep = {
  /** Still resolving whether a booking exists; draw a placeholder. */
  isLoading: boolean;
  tone: NextStepTone;
  /** One short line: what is going on. */
  headline: string;
  /** One or two sentences: what it means and what to do. */
  body: string;
  primary: NextStepPrimary | null;
  /**
   * The quieter moves (Request changes, Cancel quotation). Never drawn in the
   * phone's sticky bar — a destructive control must not sit under the thumb.
   */
  secondary: QuotationActionSpec[];
  onSecondary: (action: QuotationAction) => void;
  isBusy: boolean;
};

const ASK_VENDOR = FEATURES.clientVendorMessaging ? 'Message the vendor' : 'Contact the vendor';

/**
 * What the client should do next, worked out once for the whole page.
 *
 * Before the redesign this was spread across two bars above the tabs (the
 * response bar, then the booking bar in the slot it left) plus a card in the
 * last tab. Now one summary card on the right, and a sticky bar on phones, both
 * show it. Both read this hook so they cannot disagree about which button
 * leads.
 *
 * It decides nothing new. The gating still comes from `useQuotationActions`
 * (which moves the server allows, plus the price and clock checks) and from
 * `useQuotationBooking` (stage, `canCreate`, `blockedBy`). This only picks the
 * words and the leading button for each state those two already describe.
 *
 * Plain derivation, no memo: both inputs are fresh objects on every render, so
 * a memo would recompute every time anyway.
 */
export function useQuotationNextStep(
  quotation: QuotationDetailModel | null | undefined,
  actions: QuotationActionsState,
  booking: QuotationBookingState,
  /** Where the booking's money stands; see `quotationPaymentState` in @sinnapi/ui. */
  payment: QuotationPaymentState,
): QuotationNextStep {
  const status = quotation?.status ?? '';
  const accept = actions.actions.find((a) => a.action === 'accept');
  const rest = actions.actions.filter((a) => a.action !== 'accept');

  const base = {
    isLoading: false,
    primary: null,
    secondary: rest,
    onSecondary: actions.request,
    isBusy: actions.isBusy,
  };

  // ─── Before acceptance: the client answers the quote ───────────────────
  // `revised` still allows Accept (the current price stands until the vendor
  // sends a new one), but the move everyone is waiting on is the vendor's. Say
  // that, to match the stepper's "Changes asked", and keep Accept available.
  if (accept) {
    const isRevised = status === 'revised';
    return {
      ...base,
      tone: isRevised ? 'waiting' : 'action',
      headline: isRevised ? 'Changes asked' : 'Your turn',
      body: isRevised
        ? 'You sent this back for changes and the vendor will send an updated quote. You can still accept the current price.'
        : 'Check the price and the payment terms. Accept to lock them in, or ask for changes.',
      primary: { kind: 'accept', label: accept.label, onClick: () => actions.request('accept') },
    } satisfies QuotationNextStep;
  }

  if (actions.acceptBlockedBy === 'unpriced') {
    return {
      ...base,
      tone: 'warning',
      headline: 'No price on this quote',
      body: `There is nothing to accept yet. ${ASK_VENDOR} and ask them to send the priced quote.`,
    } satisfies QuotationNextStep;
  }

  if (actions.acceptBlockedBy === 'lapsed') {
    return {
      ...base,
      tone: 'warning',
      headline: 'This quote has expired',
      body: `It passed its valid-until date, so it can no longer be accepted. ${ASK_VENDOR} for a fresh one.`,
    } satisfies QuotationNextStep;
  }

  if (status === 'requested' || status === 'draft') {
    return {
      ...base,
      tone: 'waiting',
      headline: 'Waiting for the vendor',
      body: 'The vendor is preparing your price. You will be notified as soon as it arrives.',
    } satisfies QuotationNextStep;
  }

  if (status === 'revised') {
    return {
      ...base,
      tone: 'waiting',
      headline: 'Changes asked',
      body: 'You sent this back for changes. The vendor will send an updated quote.',
    } satisfies QuotationNextStep;
  }

  if (status === 'declined' || status === 'expired' || status === 'voided') {
    return {
      ...base,
      tone: 'closed',
      headline:
        status === 'expired'
          ? 'This quote expired'
          : status === 'declined'
            ? 'This quote was declined'
            : 'This quote was cancelled',
      body: 'It is closed and can no longer be accepted. Request a new quote if you still need the work.',
    } satisfies QuotationNextStep;
  }

  // ─── After acceptance: the booking ────────────────────────────────────
  if (status === 'accepted') {
    const { booking: made, stage, isLoading, canCreate, blockedBy, openDialog } = booking;

    if (isLoading) {
      return { ...base, isLoading: true, tone: 'waiting', headline: '', body: '' };
    }

    if (stage === 'released') {
      return {
        ...base,
        tone: 'warning',
        headline: 'Booking cancelled',
        body: 'The booking made from this quote is no longer going ahead, and the quote cannot be booked again. Ask the vendor for a fresh quote if you still want the work.',
        primary: made
          ? { kind: 'open-booking', label: 'View booking', to: `/bookings/${made.id}` }
          : null,
      } satisfies QuotationNextStep;
    }

    if (made) {
      const open = {
        kind: 'open-booking',
        label: 'Open booking',
        to: `/bookings/${made.id}`,
      } as const;
      // Same words as the stepper's Paid step, so the two never disagree.
      const byPayment: Partial<
        Record<QuotationPaymentState, Pick<QuotationNextStep, 'tone' | 'headline' | 'body'>>
      > = {
        // Escrow still loading: say nothing about money yet.
        none: {
          tone: 'done',
          headline: 'Booked',
          body: 'Your date is set. Open the booking to keep track of it.',
        },
        funded: {
          tone: 'done',
          headline: 'Paid',
          body: 'Your money is held safely by Sinnapi until you confirm the work was done.',
        },
        flagged: {
          tone: 'warning',
          headline: 'Payment being checked',
          body: 'Sinnapi is reviewing this payment. Open the booking for the details.',
        },
        refunded: {
          tone: 'warning',
          headline: 'Refunded',
          body: 'The payment for this booking was returned to you. Open the booking for the details.',
        },
        partly_refunded: {
          tone: 'warning',
          headline: 'Partly refunded',
          body: 'Part of the payment was returned to you. Open the booking for the details.',
        },
        direct: {
          tone: 'done',
          headline: 'Booked',
          body: 'You are paying the vendor directly, so Sinnapi does not track this payment. Open the booking to keep track of it.',
        },
      };

      if (made.status === 'completed') {
        return {
          ...base,
          tone: 'done',
          headline: 'All done',
          body: 'This booking is complete.',
          primary: open,
        } satisfies QuotationNextStep;
      }
      if (made.status === 'requested' && payment !== 'funded' && payment !== 'flagged') {
        return {
          ...base,
          tone: 'done',
          headline: 'Booking sent to vendor',
          body:
            payment === 'direct'
              ? 'The vendor is confirming your date. You chose to pay them directly.'
              : 'The vendor is confirming your date. Payment opens on the booking.',
          primary: open,
        } satisfies QuotationNextStep;
      }
      const copy = byPayment[payment] ?? {
        tone: 'action' as const,
        headline: 'Booked: payment due',
        body: 'Your date is set. Open the booking to pay. Your money is held safely until the work is done.',
      };
      return { ...base, ...copy, primary: open } satisfies QuotationNextStep;
    }

    if (blockedBy === 'unpriced') {
      return {
        ...base,
        tone: 'warning',
        headline: 'No price to book against',
        body: 'This quote has no price on it, so there is nothing to book yet. Ask the vendor to send the priced quote.',
      } satisfies QuotationNextStep;
    }

    if (canCreate) {
      return {
        ...base,
        tone: 'action',
        headline: 'Price agreed: now pick a date',
        body: 'Creating the booking sends the vendor your date and how you want to pay, so they can confirm.',
        primary: { kind: 'book', label: 'Create booking', onClick: openDialog },
      } satisfies QuotationNextStep;
    }
  }

  return {
    ...base,
    tone: 'closed',
    headline: 'Nothing to do',
    body: 'There is nothing left to respond to on this quote.',
  } satisfies QuotationNextStep;
}
