import { List, Skeleton, Stack, StatusChip, Typography, formatAmount } from '@sinnapi/ui';
import type { DashboardUpcomingBooking } from '@/lib/types';
import DateBadge from '../atoms/DateBadge';
import { QuietPanel } from '@sinnapi/ui/router';
import ListRow from '../molecules/ListRow';
import InlineEmpty from '../molecules/InlineEmpty';
import { countdownLabel, daysUntil } from '../../schema/overview';

type Props = {
  bookings: DashboardUpcomingBooking[];
  total: number;
  today: string | undefined;
  loading: boolean;
};

/** Bookings from today onwards, soonest first — at most five compact rows. */
export default function UpcomingList({ bookings, total, today, loading }: Props) {
  const rows = bookings.slice(0, 5);
  return (
    <QuietPanel
      title="Upcoming bookings"
      meta={total > 0 ? total : undefined}
      link={{ to: '/bookings', label: 'View all' }}
      flush={rows.length > 0}
    >
      {loading ? (
        <Stack spacing={1}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={44} sx={{ borderRadius: 2 }} />
          ))}
        </Stack>
      ) : rows.length === 0 || !today ? (
        <InlineEmpty
          text="Nothing booked ahead."
          cta={{ to: '/discover', label: 'Find vendors' }}
        />
      ) : (
        <List disablePadding>
          {rows.map((b) => (
            <ListRow
              key={b.id}
              to={`/bookings/${b.id}`}
              leading={<DateBadge date={b.event_date} />}
              title={b.vendor_name}
              subtitle={[countdownLabel(daysUntil(b.event_date, today)), b.category, b.event_title]
                .filter(Boolean)
                .join(' · ')}
              trailing={
                <Stack alignItems="flex-end" spacing={0.25} sx={{ flexShrink: 0 }}>
                  <Typography variant="body2" fontWeight={600} sx={{ whiteSpace: 'nowrap' }}>
                    {formatAmount(b.amount, b.currency)}
                  </Typography>
                  <StatusChip status={b.status} domain="booking" />
                </Stack>
              }
            />
          ))}
        </List>
      )}
    </QuietPanel>
  );
}
