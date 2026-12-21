import type { ReactElement } from 'react';
import { Box, List, Skeleton, Stack, Typography } from '@sinnapi/ui';
import PaymentsIcon from '@mui/icons-material/PaymentsOutlined';
import RequestQuoteIcon from '@mui/icons-material/RequestQuoteOutlined';
import EventAvailableIcon from '@mui/icons-material/EventAvailableOutlined';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import type { AttentionItem, AttentionKind } from '../../schema/overview';
import { QuietPanel } from '@sinnapi/ui/router';
import ListRow from '../molecules/ListRow';

// Plain icons in secondary text — no tinted badges. Urgency is carried by the
// red title AND the word "overdue", never by colour alone.
const ICONS: Record<AttentionKind, ReactElement> = {
  payment: <PaymentsIcon fontSize="small" />,
  quote: <RequestQuoteIcon fontSize="small" />,
  wrapUp: <EventAvailableIcon fontSize="small" />,
  review: <StarOutlineIcon fontSize="small" />,
};

type Props = { items: AttentionItem[]; loading: boolean };

/** What the client should do next, most urgent first. */
export default function TodoPanel({ items, loading }: Props) {
  return (
    <QuietPanel title="To do" meta={items.length || undefined} flush={!loading && items.length > 0}>
      {loading ? (
        <Stack spacing={1}>
          {[0, 1].map((i) => (
            <Skeleton key={i} variant="rounded" height={40} sx={{ borderRadius: 2 }} />
          ))}
        </Stack>
      ) : items.length === 0 ? (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ py: 0.5 }}>
          <CheckCircleIcon fontSize="small" sx={{ color: 'success.main' }} />
          <Typography variant="body2" color="text.secondary">
            You're all caught up.
          </Typography>
        </Stack>
      ) : (
        <List disablePadding>
          {items.map((item) => (
            <ListRow
              key={item.kind}
              to={item.to}
              leading={
                <Box
                  sx={{
                    display: 'flex',
                    color: item.urgent ? 'error.main' : 'text.secondary',
                  }}
                >
                  {ICONS[item.kind]}
                </Box>
              }
              title={item.title}
              titleColor={item.urgent ? 'error.main' : 'text.primary'}
              subtitle={item.detail}
              trailing={<ChevronRightIcon fontSize="small" sx={{ color: 'text.disabled' }} />}
            />
          ))}
        </List>
      )}
    </QuietPanel>
  );
}
