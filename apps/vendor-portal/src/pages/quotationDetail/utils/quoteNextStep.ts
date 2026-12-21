import type { QuotationPaymentState } from '@sinnapi/ui';

/**
 * "What do I do now?" for one quotation, as data — the quotation twin of the
 * booking page's `nextStep`. Pure, so every state reads in one place.
 *
 * Since the 2026-12-20 redesign this only decides the words and the main
 * button. Where the quote stands on its path is the shared
 * `quotationMilestones` (drawn by `MilestoneStepper`), which the client's page
 * uses too.
 */

export type QuoteNextStepInput = {
  status: string;
  /** `package` when the client ordered one of the vendor's published packages. */
  quoteOrigin: string | null;
  /** The price passed its valid-until date (or the row is `expired`). */
  isLapsed: boolean;
  /** "13 Nov 2026", for sentences. */
  validUntilLabel: string | null;
  /** Whole days left on the price; null when undated. */
  daysLeft: number | null;
  /** What the client last said (changes asked, why they declined…). */
  clientNote: string | null;
  bookingStage: 'not-accepted' | 'bookable' | 'booked' | 'released';
  bookingId: string | null;
  /** The booking's own status (`requested` = waiting for the vendor to confirm). */
  bookingStatus: string | null;
  /** Where the client's money stands; see `quotationPaymentState`. */
  payment: QuotationPaymentState;
  canWithdraw: boolean;
};

export type QuotePrimary =
  | { kind: 'build'; label: string; title: string; prefill: boolean }
  /** Scroll to the package order card in the main column. */
  | { kind: 'review'; label: string }
  | { kind: 'link'; to: string; label: string };

export type QuoteNextStep = {
  tone: 'todo' | 'waiting' | 'ok' | 'stopped';
  title: string;
  body: string;
  /** The client's words, quoted under the body when they matter. */
  quote: string | null;
  primary: QuotePrimary | null;
  showWithdraw: boolean;
};

export function quoteNextStep(i: QuoteNextStepInput): QuoteNextStep {
  const base = {
    quote: null as string | null,
    primary: null as QuotePrimary | null,
    showWithdraw: false,
  };

  switch (i.status) {
    case 'requested':
    case 'draft':
      if (i.quoteOrigin === 'package' && i.status === 'requested') {
        return {
          ...base,
          tone: 'todo',
          title: 'The client chose one of your packages',
          body: 'Check the order, then approve it or change the price.',
          primary: { kind: 'review', label: 'Review the order' },
        };
      }
      return {
        ...base,
        tone: 'todo',
        title: 'New request — send your price',
        body: 'Read what the client asked for, then tell them what it will cost.',
        primary: {
          kind: 'build',
          label: 'Price this request',
          title: 'Price this request',
          prefill: false,
        },
      };

    case 'revised':
      return {
        ...base,
        tone: 'todo',
        title: 'The client asked for changes',
        body: 'Change your price or items and send it again.',
        quote: i.clientNote,
        primary: {
          kind: 'build',
          label: 'Update the quote',
          title: 'Update your quote',
          prefill: true,
        },
        showWithdraw: i.canWithdraw,
      };

    case 'expired':
    case 'sent':
      if (i.isLapsed || i.status === 'expired') {
        return {
          ...base,
          tone: 'todo',
          title: 'Your price has expired',
          body: 'The client can no longer accept it. If you still want the job, send a new price.',
          primary: {
            kind: 'build',
            label: 'Send a new price',
            title: 'Send a new price',
            prefill: true,
          },
          showWithdraw: i.canWithdraw,
        };
      }
      return {
        ...base,
        tone: 'waiting',
        title: 'Waiting for the client',
        body:
          (i.validUntilLabel
            ? `Your price is valid until ${i.validUntilLabel}` +
              (i.daysLeft !== null
                ? i.daysLeft === 0
                  ? ' (today is the last day). '
                  : ` (${i.daysLeft} day${i.daysLeft === 1 ? '' : 's'} left). `
                : '. ')
            : '') + 'We will tell you when they answer.',
        showWithdraw: i.canWithdraw,
      };

    case 'accepted':
      if (i.bookingStage === 'booked' && i.bookingId) {
        const open = {
          kind: 'link',
          to: `/bookings/${i.bookingId}`,
          label: 'Open the booking',
        } as const;
        if (i.bookingStatus === 'requested') {
          return {
            ...base,
            tone: 'todo',
            title: 'The client picked a date',
            body: 'Open the booking to confirm the date, or decline if you are not free.',
            primary: open,
          };
        }
        if (i.bookingStatus === 'completed') {
          return {
            ...base,
            tone: 'ok',
            title: 'Job done',
            body: 'This booking is complete.',
            primary: open,
          };
        }
        // Same words as the stepper's Paid step, so the two never disagree.
        const byPayment: Partial<
          Record<
            QuotationPaymentState,
            { tone: QuoteNextStep['tone']; title: string; body: string }
          >
        > = {
          unpaid: {
            tone: 'waiting',
            title: 'Booked: waiting for payment',
            body: 'The date is confirmed. We will tell you when the client pays.',
          },
          funded: {
            tone: 'ok',
            title: 'Paid: money with Sinnapi',
            body: 'The client has paid. Sinnapi holds the money and pays it to you as agreed.',
          },
          flagged: {
            tone: 'waiting',
            title: 'Payment being checked',
            body: 'Sinnapi is reviewing this payment. Open the booking for the details.',
          },
          refunded: {
            tone: 'stopped',
            title: 'Money returned to the client',
            body: 'The payment for this booking was refunded. Open the booking for the details.',
          },
          partly_refunded: {
            tone: 'stopped',
            title: 'Part of the money was returned',
            body: 'Part of the payment was refunded to the client. Open the booking for the details.',
          },
          direct: {
            tone: 'ok',
            title: 'Booked',
            body: 'The client is paying you directly, so Sinnapi does not track this payment.',
          },
        };
        const copy = byPayment[i.payment] ?? {
          tone: 'ok' as const,
          title: 'Booked',
          body: 'Open the booking to see the date and the money.',
        };
        return { ...base, ...copy, primary: open };
      }
      if (i.bookingStage === 'released') {
        return {
          ...base,
          tone: 'stopped',
          title: 'The booking from this quote ended',
          body: 'It was declined or cancelled. Open it to see why.',
          primary: i.bookingId
            ? { kind: 'link', to: `/bookings/${i.bookingId}`, label: 'Open the booking' }
            : null,
        };
      }
      return {
        ...base,
        tone: 'waiting',
        title: 'Accepted — the client will pick a date',
        body: 'Nothing to do yet. When they book, you will get a booking request to answer.',
      };

    case 'declined':
      return {
        ...base,
        tone: 'stopped',
        title: 'The client declined this quote',
        body: i.clientNote ? 'This is what they said:' : 'Nothing more is needed from you.',
        quote: i.clientNote,
      };

    case 'voided':
      return {
        ...base,
        tone: 'stopped',
        title: 'This quote was cancelled',
        body: i.clientNote ? 'The reason given:' : 'Nothing more is needed from you.',
        quote: i.clientNote,
      };

    default:
      return { ...base, tone: 'ok', title: 'Quote', body: '' };
  }
}
