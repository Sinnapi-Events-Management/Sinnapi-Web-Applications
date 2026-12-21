import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, Stack, Typography, alpha } from '@sinnapi/ui';
import StarRounded from '@mui/icons-material/StarRounded';
import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import type { ReviewTab } from '../../schema';

/** A soft round icon plate, gold in light mode, neutral on charcoal. */
function IconPlate({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={(t) => ({
        width: 64,
        height: 64,
        mx: 'auto',
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        color: 'secondary.main',
        bgcolor: t.palette.mode === 'dark' ? 'action.hover' : alpha(t.palette.secondary.main, 0.12),
        '& svg': { fontSize: 32 },
      })}
    >
      {children}
    </Box>
  );
}

/** Nothing to rate and nothing rated: the client has no started bookings yet. */
export function ReviewsFirstRun() {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <IconPlate>
        <StarRounded />
      </IconPlate>
      <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
        Nothing to rate yet
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 420, mx: 'auto' }}>
        When your event starts, the vendors you booked show up here. One tap rates them.
      </Typography>
      <Button component={RouterLink} to="/bookings" variant="contained" sx={{ mt: 3 }}>
        View bookings
      </Button>
    </Card>
  );
}

/**
 * The To rate tab with nothing left on it (user's choice: say so warmly,
 * rather than show an empty tab).
 */
export function ReviewsAllCaughtUp({
  ratedCount,
  onSeeRated,
}: {
  ratedCount: number;
  onSeeRated: () => void;
}) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <IconPlate>
        <CelebrationOutlined />
      </IconPlate>
      <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
        All caught up
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 420, mx: 'auto' }}>
        You rated every vendor you worked with. Thank you, it helps other clients choose.
      </Typography>
      {ratedCount > 0 && (
        <Button variant="outlined" onClick={onSeeRated} sx={{ mt: 3 }}>
          See your {ratedCount === 1 ? 'rating' : `${ratedCount} ratings`}
        </Button>
      )}
    </Card>
  );
}

/**
 * A slim note above the rows just rated, when they were the last ones. The
 * rows stay on the tab (they are held in place), so this says the job is done
 * without moving anything.
 */
export function ReviewsDoneBanner() {
  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="center"
      role="status"
      sx={(t) => ({
        px: 2,
        py: 1.25,
        borderRadius: 2,
        bgcolor: t.palette.mode === 'dark' ? 'action.hover' : alpha(t.palette.success.main, 0.08),
        border: 1,
        borderColor: 'divider',
      })}
    >
      <CelebrationOutlined sx={{ color: 'success.main', fontSize: 22 }} />
      <Typography variant="body2" fontWeight={600}>
        All caught up. Thank you for rating!
      </Typography>
    </Stack>
  );
}

const TAB_EMPTY: Record<ReviewTab, string> = {
  'to-rate': 'Nothing waiting for a rating.',
  rated: 'You have not rated anyone yet. Tap a star on the To rate tab.',
};

/** An empty tab, or a search with no match. One line, not a poster. */
export function ReviewsTabEmpty({
  tab,
  searching,
  onClearSearch,
}: {
  tab: ReviewTab;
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
        {searching ? 'No ratings match your search.' : TAB_EMPTY[tab]}
      </Typography>
      {searching && (
        <Button size="small" onClick={onClearSearch}>
          Clear search
        </Button>
      )}
    </Stack>
  );
}
