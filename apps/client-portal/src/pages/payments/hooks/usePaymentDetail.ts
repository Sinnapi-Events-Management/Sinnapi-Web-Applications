import { useBooking, useBookingEscrow, useVendorContact } from '@/hooks/queries';
import { one } from '@/lib/rel';
import { formatTimeWindow } from '@/lib/timeWindow';
import type { BookingEventModel, PaymentListModel, VendorRefModel } from '@/lib/types';

/** Payment statuses where money actually reached Sinnapi, so the escrow is about it. */
const MONEY_MOVED = ['succeeded', 'refunded', 'partially_refunded'];

/**
 * What the payment details modal shows beyond the row: the booking, its
 * vendor (with the phone, under the usual unlock rule) and, for an escrow
 * payment that went through, where the money is now.
 *
 * Reads through the same queries as the booking page, under the same keys,
 * so "Open booking" right after lands on a page that is already loaded, and
 * a change on either page refreshes both.
 *
 * Nothing loads until a payment is open.
 */
export function usePaymentDetail(payment: PaymentListModel | null) {
  const bookingId = payment?.booking_id ?? undefined;
  const booking = useBooking(bookingId);
  const b = booking.data ?? null;

  const vendor = one<VendorRefModel>(b?.vendors);
  const { contact, isLoading: contactLoading } = useVendorContact(vendor?.owner_id);

  // A failed or pending try never reached escrow: the booking's escrow record
  // then describes some other attempt, and showing it here would suggest
  // this one is being held.
  const showsEscrow = payment?.purpose === 'escrow_funding' && MONEY_MOVED.includes(payment.status);
  const escrow = useBookingEscrow(showsEscrow ? bookingId : undefined);

  return {
    booking: b,
    bookingLoading: !!bookingId && booking.isLoading,
    vendor,
    /** For "Message vendor": the conversation RPC is keyed on the vendor id. */
    vendorId: b?.vendor_id ?? null,
    event: one<BookingEventModel>(b?.events),
    timeWindow: formatTimeWindow(b?.start_time, b?.end_time),
    contact,
    contactLoading,
    escrow: showsEscrow ? (escrow.data ?? null) : null,
    escrowLoading: showsEscrow && escrow.isLoading,
  };
}

export type PaymentDetail = ReturnType<typeof usePaymentDetail>;
