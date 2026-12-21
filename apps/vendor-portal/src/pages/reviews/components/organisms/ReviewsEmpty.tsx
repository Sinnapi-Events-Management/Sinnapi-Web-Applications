import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { alpha, Box, Button, Card, Stack, Typography } from '@sinnapi/ui';
import StarRounded from '@mui/icons-material/StarRounded';
import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import type { ReplyFilter } from '../../schema';

/** A soft round icon plate: gold tint in light mode, neutral on charcoal. */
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

/**
 * Never reviewed. Points at Bookings: reviews are written off started
 * bookings, so delivering one is the only thing a vendor can do about having
 * none.
 */
export function ReviewsFirstRun() {
  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 3, p: { xs: 3, sm: 5 }, textAlign: 'center', maxWidth: 720, mx: 'auto' }}
    >
      <IconPlate>
        <StarRounded />
      </IconPlate>
      <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
        No reviews yet
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 460, mx: 'auto' }}>
        Clients can rate you once their event starts. Every review lands here, and a kind reply
        shows new clients you care.
      </Typography>
      <Button component={RouterLink} to="/bookings" variant="contained" sx={{ mt: 3 }}>
        View your bookings
      </Button>
    </Card>
  );
}

/** The To reply tab with nothing owed (user's choice: say so warmly). */
export function ReviewsAllReplied({ onSeeAll }: { onSeeAll: () => void }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <IconPlate>
        <CelebrationOutlined />
      </IconPlate>
      <Typography variant="h6" fontWeight={700} sx={{ mt: 2 }}>
        All replied
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 420, mx: 'auto' }}>
        You have answered every review. Clients notice a vendor who replies.
      </Typography>
      <Button variant="outlined" onClick={onSeeAll} sx={{ mt: 3 }}>
        See all reviews
      </Button>
    </Card>
  );
}

const TAB_EMPTY: Record<ReplyFilter, string> = {
  'to-reply': 'Nothing waiting for a reply.',
  replied: 'You have not replied to any review yet.',
  all: 'No reviews here.',
};

/** An empty tab, or a narrowing with no match. One line, not a poster. */
export function ReviewsTabEmpty({
  tab,
  narrowed,
  onClear,
}: {
  tab: ReplyFilter;
  narrowed: boolean;
  onClear: () => void;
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
      {narrowed && <SearchOffRounded sx={{ color: 'text.disabled', fontSize: 36 }} />}
      <Typography color="text.secondary">
        {narrowed ? 'No reviews match your search or score.' : TAB_EMPTY[tab]}
      </Typography>
      {narrowed && (
        <Button size="small" onClick={onClear}>
          Show all reviews
        </Button>
      )}
    </Stack>
  );
}
