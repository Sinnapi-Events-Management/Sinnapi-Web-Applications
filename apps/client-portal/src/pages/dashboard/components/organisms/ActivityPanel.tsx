import { Box, List, Skeleton, Stack, Typography } from '@sinnapi/ui';
import { formatRelativeTime } from '@sinnapi/ui/messaging';
import { NotificationIcon, type NotificationView } from '@sinnapi/ui/notifications';
import { QuietPanel } from '@sinnapi/ui/router';
import ListRow from '../molecules/ListRow';

type Props = {
  items: Array<{ notification: NotificationView; to: string }>;
  loading: boolean;
  error: unknown;
};

/** The four latest updates, one line each; "View all" opens the feed. */
export default function ActivityPanel({ items, loading, error }: Props) {
  return (
    <QuietPanel
      title="Recent activity"
      link={{ to: '/notifications', label: 'View all' }}
      flush={!loading && !error && items.length > 0}
    >
      {loading ? (
        <Stack spacing={1}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={36} sx={{ borderRadius: 2 }} />
          ))}
        </Stack>
      ) : error ? (
        <Typography variant="body2" color="error.main">
          Recent activity could not load.
        </Typography>
      ) : items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Updates on your quotes, bookings and payments will appear here.
        </Typography>
      ) : (
        <List disablePadding>
          {items.map(({ notification, to }) => (
            <ListRow
              key={notification.id}
              to={to}
              leading={<NotificationIcon domain={notification.domain} size={28} />}
              title={notification.headline}
              bold={notification.unread}
              subtitle={formatRelativeTime(notification.createdAt) || '—'}
              trailing={
                notification.unread ? (
                  <Box
                    aria-label="Unread"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: 'secondary.main',
                      flexShrink: 0,
                    }}
                  />
                ) : undefined
              }
            />
          ))}
        </List>
      )}
    </QuietPanel>
  );
}
