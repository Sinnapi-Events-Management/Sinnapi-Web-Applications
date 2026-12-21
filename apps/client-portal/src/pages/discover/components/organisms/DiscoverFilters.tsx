import { Box, Button, Drawer, IconButton, Stack, Typography, useMediaQuery } from '@sinnapi/ui';
import type { Theme } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import type { ComponentProps } from 'react';
import { SIDEBAR_BREAKPOINT } from '../../schema/filters';
import FilterPanel from './FilterPanel';

type Props = Omit<ComponentProps<typeof FilterPanel>, 'hideHeader'> & {
  drawerOpen: boolean;
  onDrawerClose: () => void;
  /** Live size of the filtered set, for the drawer's "Show N vendors". */
  total: number;
  isRefreshing: boolean;
};

/** The 64px app bar plus a 32px gap — the sidebar sticks just under it. */
const STICKY_TOP = 96;

/**
 * Where the filter panel lives (user's choice, 2026-12-20: a sticky sidebar).
 *
 * From `lg`: a 272px column that sticks under the app bar as the grid scrolls,
 * scrolling on its own if it is taller than the screen.
 * Below `lg`: the same panel in a drawer — a bottom sheet on phones (thumb
 * reach), a right-hand panel on tablets — opened from the results bar's
 * Filters button. Filters apply live; the footer button only closes the
 * drawer, and says how many vendors are waiting so it is never a guess.
 */
export default function DiscoverFilters({
  drawerOpen,
  onDrawerClose,
  total,
  isRefreshing,
  ...panel
}: Props) {
  // noSsr: this is a client-only SPA, so read the real width on the first
  // render instead of rendering the drawer layout and swapping a frame later.
  const wide = useMediaQuery((t: Theme) => t.breakpoints.up(SIDEBAR_BREAKPOINT), { noSsr: true });
  const phone = useMediaQuery((t: Theme) => t.breakpoints.down('sm'), { noSsr: true });

  if (wide) {
    return (
      <Box
        component="aside"
        aria-label="Filters"
        sx={{
          position: 'sticky',
          top: STICKY_TOP,
          alignSelf: 'start',
          maxHeight: `calc(100vh - ${STICKY_TOP + 16}px)`,
          overflowY: 'auto',
          border: 1,
          borderColor: 'divider',
          borderRadius: 3,
          bgcolor: 'background.paper',
          px: 2.25,
          py: 1.5,
        }}
      >
        <FilterPanel {...panel} />
      </Box>
    );
  }

  return (
    <Drawer
      anchor={phone ? 'bottom' : 'right'}
      open={drawerOpen}
      onClose={onDrawerClose}
      PaperProps={{
        sx: phone
          ? { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88vh' }
          : { width: 380, maxWidth: '100%' },
      }}
    >
      <Stack sx={{ height: '100%', maxHeight: phone ? '88vh' : '100vh' }}>
        {phone && (
          <Box
            aria-hidden
            sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider', mx: 'auto', mt: 1 }}
          />
        )}
        <Stack
          direction="row"
          alignItems="center"
          sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider' }}
        >
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700, flex: 1 }}>
            Filters
          </Typography>
          <IconButton aria-label="Close filters" onClick={onDrawerClose}>
            <CloseRounded />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: 'auto', px: 2 }}>
          <FilterPanel {...panel} hideHeader />
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 2,
            py: 1.5,
            borderTop: 1,
            borderColor: 'divider',
            pb: 'calc(12px + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <Button
            color="inherit"
            variant="outlined"
            disabled={!panel.filters.isActive}
            onClick={panel.filters.reset}
            sx={{ flex: 1, borderRadius: 999 }}
          >
            Clear all
          </Button>
          <Button variant="contained" onClick={onDrawerClose} sx={{ flex: 2, borderRadius: 999 }}>
            {isRefreshing ? 'Updating…' : `Show ${total} ${total === 1 ? 'vendor' : 'vendors'}`}
          </Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}
