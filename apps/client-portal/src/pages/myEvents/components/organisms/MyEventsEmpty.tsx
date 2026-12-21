import { Box, Button, Card, Stack, Typography } from '@sinnapi/ui';
import AddIcon from '@mui/icons-material/Add';
import EditCalendarOutlined from '@mui/icons-material/EditCalendarOutlined';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import HandshakeOutlined from '@mui/icons-material/HandshakeOutlined';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import type { EventTab } from '../../schema';

const STEPS = [
  {
    icon: <EditCalendarOutlined />,
    title: 'Post your event',
    body: 'Name, date and place. Vendors who fit can express interest.',
  },
  {
    icon: <AccountBalanceWalletOutlined />,
    title: 'Set a budget',
    body: 'Split it into lines like venue, food and photos.',
  },
  {
    icon: <HandshakeOutlined />,
    title: 'Pick vendors',
    body: 'Compare quotes and book, with your money protected.',
  },
];

/** First run: the client has never posted. Explains the three steps, one button. */
export function MyEventsFirstRun({ onCreate }: { onCreate: () => void }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <Typography variant="h5" fontWeight={700}>
        Plan your first event
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 520, mx: 'auto' }}>
        Everything for one occasion in one place: the budget, the vendors and the bookings.
      </Typography>

      <Box
        component="ol"
        sx={{
          listStyle: 'none',
          p: 0,
          my: { xs: 3, sm: 4 },
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          textAlign: { xs: 'left', sm: 'center' },
        }}
      >
        {STEPS.map((step, i) => (
          <Stack
            component="li"
            key={step.title}
            direction={{ xs: 'row', sm: 'column' }}
            spacing={1.5}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 2,
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'action.hover',
                color: 'text.secondary',
              }}
            >
              {step.icon}
            </Box>
            <Box>
              <Typography fontWeight={700}>
                {i + 1}. {step.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {step.body}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Box>

      <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={onCreate}>
        Post an event
      </Button>
    </Card>
  );
}

const TAB_EMPTY: Record<EventTab, string> = {
  upcoming: 'No upcoming events. Post one, or reopen a closed event.',
  past: 'No past events yet. Events move here the day after they happen.',
  closed: 'No closed events. Closing an event hides it from vendors without losing anything.',
};

/** A tab with nothing in it, or a search with no match. One line, not a poster. */
export function MyEventsTabEmpty({
  tab,
  searching,
  onClearSearch,
}: {
  tab: EventTab;
  searching: boolean;
  onClearSearch: () => void;
}) {
  return (
    <Stack
      alignItems="center"
      spacing={1.5}
      sx={{
        py: { xs: 5, sm: 7 },
        px: 2,
        textAlign: 'center',
        border: 1,
        borderStyle: 'dashed',
        borderColor: 'divider',
        borderRadius: 3,
      }}
    >
      {searching && <SearchOffRounded sx={{ color: 'text.disabled', fontSize: 36 }} />}
      <Typography color="text.secondary">
        {searching ? 'No events match your search.' : TAB_EMPTY[tab]}
      </Typography>
      {searching && (
        <Button size="small" onClick={onClearSearch}>
          Clear search
        </Button>
      )}
    </Stack>
  );
}
