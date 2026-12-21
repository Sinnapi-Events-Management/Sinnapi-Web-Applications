import { isBookingFunded } from './paymentWindow';
import type { QuotationBookingStage } from './bookingFromQuotation';

/**
 * The six milestones of a quotation, from request to finished booking, as the
 * stepper under both portals' quote heroes draws them (redesign 2026-12-20).
 *
 * ONE RULE SET, TWO VOICES. The client and the vendor look at the same quote,
 * so whether a step is done, current or stopped is decided once, here. Only the
 * words differ: the vendor's page has said "Request / Price sent" since
 * 2026-11-17, and a caption like "Your turn" is true for exactly one of the
 * two readers.
 *
 * Paid sits between Booked and Done because that is when money moves: after
 * the vendor confirms the date and before the event. It ticks when the client
 * has funded escrow (`isBookingFunded`, the payment window's rule), not when
 * the vendor is paid out. That is the user's choice for both portals.
 */
export type MilestoneState = 'done' | 'current' | 'upcoming' | 'stopped' | 'skipped';

export type MilestoneStep = {
  key: string;
  label: string;
  state: MilestoneState;
  /** A short note under the step ("Your turn", "Payment due"). */
  caption?: string;
  /** Colours the caption amber on an otherwise done step ("Being checked"). */
  captionTone?: 'warning';
};

export type QuotationViewer = 'client' | 'vendor';

/**
 * Where the money for a quote's booking stands.
 *
 *   none             no live booking yet, or the escrow read has not landed
 *   direct           paid off-platform (`payment_type = 'direct'`); Sinnapi cannot see it
 *   unpaid           escrow not funded (no row, `initiated` or `failed`)
 *   funded           money is in, by `isBookingFunded`
 *   flagged          funded, but disputed or under admin review
 *   refunded / partly_refunded
 *
 * Only `'direct'` counts as off-platform. `payment_type` is nullable, and a null
 * stays on the escrow path, so it is only ticked on real evidence of payment.
 */
export type QuotationPaymentState =
  | 'none'
  | 'direct'
  | 'unpaid'
  | 'funded'
  | 'flagged'
  | 'refunded'
  | 'partly_refunded';

const FLAGGED_ESCROW = ['disputed', 'admin_review'];

export function quotationPaymentState(input: {
  hasLiveBooking: boolean;
  paymentType: string | null | undefined;
  paymentSettledAt: string | null | undefined;
  escrowStatus: string | null | undefined;
}): QuotationPaymentState {
  const { hasLiveBooking, paymentType, paymentSettledAt, escrowStatus } = input;
  if (!hasLiveBooking) return 'none';
  if (paymentType === 'direct') return 'direct';
  if (escrowStatus === 'refunded') return 'refunded';
  if (escrowStatus === 'partially_refunded') return 'partly_refunded';
  if (!isBookingFunded({ paymentSettledAt, escrowStatus })) return 'unpaid';
  return FLAGGED_ESCROW.includes(escrowStatus ?? '') ? 'flagged' : 'funded';
}

const KEYS = ['requested', 'quoted', 'accepted', 'booked', 'paid', 'done'] as const;

type Voice = {
  labels: Record<(typeof KEYS)[number], string>;
  waitingForPrice: string;
  packageOrdered: string;
  changesAsked: string;
  awaitingAnswer: string;
  pickDate: string;
  confirmDate: string;
  paymentDue: string;
  /** Caption under a ticked Paid step; `undefined` for none. */
  funded?: string;
  refunded: string;
};

/** The words, per reader. Kept together so the two can be compared side by side. */
const VOICE: Record<QuotationViewer, Voice> = {
  client: {
    labels: {
      requested: 'Requested',
      quoted: 'Quoted',
      accepted: 'Accepted',
      booked: 'Booked',
      paid: 'Paid',
      done: 'Done',
    },
    waitingForPrice: 'Waiting for vendor',
    packageOrdered: 'Waiting for vendor',
    changesAsked: 'Changes asked',
    awaitingAnswer: 'Your turn',
    pickDate: 'Pick a date',
    confirmDate: 'Waiting for vendor',
    paymentDue: 'Payment due',
    refunded: 'Refunded',
  },
  vendor: {
    labels: {
      requested: 'Request',
      quoted: 'Price sent',
      accepted: 'Accepted',
      booked: 'Booked',
      paid: 'Paid',
      done: 'Done',
    },
    waitingForPrice: 'Your turn',
    packageOrdered: 'Review the order',
    changesAsked: 'Changes asked',
    awaitingAnswer: 'Waiting for client',
    pickDate: 'Client picks a date',
    confirmDate: 'Confirm the date',
    paymentDue: 'Waiting for payment',
    funded: 'Money with Sinnapi',
    refunded: 'Returned to client',
  },
};

const ENDED_CAPTION: Record<string, string> = {
  declined: 'Declined',
  expired: 'Expired',
  voided: 'Cancelled',
};

const [REQ, QUO, ACC, BKD, PAID, DONE] = [0, 1, 2, 3, 4, 5];

export type QuotationMilestonesInput = {
  viewer: QuotationViewer;
  quotationStatus: string;
  /** `'package'` when the client ordered a published package (vendor approves). */
  quoteOrigin?: string | null;
  /** Whether the vendor ever sent a price; decides where a dead quote stopped. */
  wasSent: boolean;
  /** Past its valid-until date, whatever the status column says. */
  isLapsed?: boolean;
  bookingStage: QuotationBookingStage;
  bookingStatus: string | null;
  payment: QuotationPaymentState;
};

/**
 * Where on the path a quote stands. Pure: the stepper only draws what this
 * returns.
 *
 * Each step gets its own state rather than "everything before index N is done",
 * because Paid does not fit a straight line: a booking can be paid directly
 * (skipped), refunded (stopped), or paid but under review (done, amber note).
 *
 * `revised` means the client asked for changes, so the move is the vendor's:
 * the price step goes back to current with "Changes asked".
 *
 * A quote that ended stops at the step it never reached, drawn as stopped
 * rather than greyed, so it reads as ended rather than unfinished. A sent quote
 * past its date stops at Accepted with "Expired", even while the row still
 * says `sent`. Nothing marks it `expired` when the date passes.
 */
export function quotationMilestones(input: QuotationMilestonesInput): MilestoneStep[] {
  const { viewer, quotationStatus, quoteOrigin, wasSent, isLapsed } = input;
  const { bookingStage, bookingStatus, payment } = input;
  const v = VOICE[viewer];

  const steps: MilestoneStep[] = KEYS.map((key) => ({
    key,
    label: v.labels[key],
    state: 'upcoming',
  }));
  const set = (i: number, state: MilestoneState, caption?: string, captionTone?: 'warning') => {
    steps[i] = { ...steps[i], state, caption, captionTone };
  };
  const doneUpTo = (i: number) => {
    for (let k = 0; k < i; k++) set(k, 'done');
  };

  const ended =
    quotationStatus in ENDED_CAPTION
      ? ENDED_CAPTION[quotationStatus]
      : quotationStatus === 'sent' && isLapsed
        ? ENDED_CAPTION.expired
        : null;
  if (ended) {
    const at = wasSent ? ACC : QUO;
    doneUpTo(at);
    set(at, 'stopped', ended);
    return steps;
  }

  switch (quotationStatus) {
    case 'requested':
    case 'draft':
      doneUpTo(QUO);
      set(QUO, 'current', quoteOrigin === 'package' ? v.packageOrdered : v.waitingForPrice);
      return steps;
    case 'revised':
      doneUpTo(QUO);
      set(QUO, 'current', v.changesAsked);
      return steps;
    case 'sent':
      doneUpTo(ACC);
      set(ACC, 'current', v.awaitingAnswer);
      return steps;
    case 'accepted':
      break;
    default:
      // An unknown status: claim only that it was requested.
      set(REQ, 'done');
      return steps;
  }

  // ── Accepted: the booking, then the money, then the event ──────────────
  doneUpTo(BKD);

  if (bookingStage === 'released') {
    set(BKD, 'stopped', 'Cancelled');
    return steps;
  }
  if (bookingStage !== 'booked') {
    set(BKD, 'current', v.pickDate);
    return steps;
  }

  const confirmed = bookingStatus !== 'requested';
  if (confirmed) set(BKD, 'done');
  else set(BKD, 'current', v.confirmDate);

  // Worked out independently of Booked: money can land before the vendor
  // confirms, and the stepper says so when it has.
  switch (payment) {
    case 'direct':
      set(PAID, 'skipped', 'Paid directly');
      break;
    case 'funded':
      set(PAID, 'done', v.funded);
      break;
    case 'flagged':
      set(PAID, 'done', 'Being checked', 'warning');
      break;
    case 'refunded':
      set(PAID, 'stopped', v.refunded);
      return steps;
    case 'partly_refunded':
      set(PAID, 'stopped', viewer === 'vendor' ? 'Partly returned' : 'Partly refunded');
      return steps;
    case 'unpaid':
      // Due once the date is confirmed; until then it is just next.
      if (confirmed) set(PAID, 'current', v.paymentDue);
      break;
    default:
      // 'none': the escrow read has not landed. Draw nothing either way.
      break;
  }

  if (bookingStatus === 'completed') {
    set(DONE, 'done');
  } else if (confirmed && payment !== 'none' && steps[PAID].state !== 'current') {
    set(DONE, 'current', bookingStatus === 'in_progress' ? 'Happening now' : 'Coming up');
  }

  return steps;
}
