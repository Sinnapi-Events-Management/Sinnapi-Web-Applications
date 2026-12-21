import { InfoRow, Skeleton, Stack, StatusChip } from '@sinnapi/ui';
import TagIcon from '@mui/icons-material/Tag';
import CelebrationIcon from '@mui/icons-material/CelebrationOutlined';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonthOutlined';
import ScheduleIcon from '@mui/icons-material/ScheduleOutlined';
import PlaceIcon from '@mui/icons-material/PlaceOutlined';
import { formatDate } from '@/lib/config';
import type { PaymentDetail } from '../../hooks/usePaymentDetail';
import DetailSection from '@/components/detail/DetailSection';

type Props = { detail: PaymentDetail };

/**
 * What the payment was for: the booking's code and status, the client's own
 * event it belongs to, and when and where it happens. The same `InfoRow`s as
 * the booking page's facts card, so a fact reads the same in both places.
 *
 * The event row appears only for a booking filed under one of the client's
 * events; the time row only when the request carried times.
 */
export default function PaymentBookingSection({ detail }: Props) {
  const { booking: b, bookingLoading, event, timeWindow } = detail;

  if (bookingLoading) {
    return (
      <DetailSection title="Booking">
        <Stack spacing={1}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="text" height={32} />
          ))}
        </Stack>
      </DetailSection>
    );
  }
  if (!b) return null;

  return (
    <DetailSection title="Booking" action={<StatusChip status={b.status} domain="booking" />}>
      <Stack>
        <InfoRow
          label="Booking code"
          icon={<TagIcon />}
          value={b.reference_no}
          copyValue={b.reference_no ?? undefined}
          mono
        />
        {event?.title && <InfoRow label="Event" icon={<CelebrationIcon />} value={event.title} />}
        <InfoRow label="Date" icon={<CalendarMonthIcon />} value={formatDate(b.event_date)} />
        {timeWindow && <InfoRow label="Time" icon={<ScheduleIcon />} value={timeWindow} />}
        <InfoRow label="Place" icon={<PlaceIcon />} value={b.location} />
      </Stack>
    </DetailSection>
  );
}
