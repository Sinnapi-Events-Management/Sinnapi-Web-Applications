import { Badge, Box, Button, CircularProgress, FacetSelect, Stack, Typography } from '@sinnapi/ui';
import TuneRounded from '@mui/icons-material/TuneRounded';
import { SIDEBAR_BREAKPOINT, SORT_OPTIONS } from '../../schema/filters';
import type { VendorFilters } from '../../hooks/useVendorFilters';

type Props = {
  filters: VendorFilters;
  heading: string;
  total: number;
  isLoading: boolean;
  isRefreshing: boolean;
  onOpenFilters: () => void;
};

/**
 * The line above the grid: what is listed and how many, the sort, and —
 * below the sidebar breakpoint — the Filters button with a count of what is
 * applied. On phones and tablets it sticks under the app bar, so filters are
 * always one tap away however far the client has scrolled.
 */
export default function ResultsBar({
  filters,
  heading,
  total,
  isLoading,
  isRefreshing,
  onOpenFilters,
}: Props) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      sx={{
        mb: 1.5,
        minWidth: 0,
        position: { xs: 'sticky', [SIDEBAR_BREAKPOINT]: 'static' },
        top: { xs: 56, sm: 64 },
        zIndex: (t) => t.zIndex.appBar - 1,
        bgcolor: 'background.default',
        py: { xs: 1, [SIDEBAR_BREAKPOINT]: 0 },
        mx: { xs: -2, md: 0 },
        px: { xs: 2, md: 0 },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h6" component="h2" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
          {heading}
        </Typography>
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          sx={{ color: 'text.secondary' }}
          aria-live="polite"
        >
          <Typography variant="body2" noWrap sx={{ fontVariantNumeric: 'lining-nums' }}>
            {isLoading ? 'Loading vendors…' : `${total} ${total === 1 ? 'vendor' : 'vendors'}`}
          </Typography>
          {isRefreshing && !isLoading && (
            <CircularProgress size={12} color="inherit" aria-label="Updating" />
          )}
        </Stack>
      </Box>

      <Badge
        color="secondary"
        badgeContent={filters.activeCount}
        sx={{ display: { xs: 'inline-flex', [SIDEBAR_BREAKPOINT]: 'none' }, flexShrink: 0 }}
      >
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<TuneRounded />}
          onClick={onOpenFilters}
          sx={{
            borderRadius: 999,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            height: 40,
          }}
        >
          Filters
        </Button>
      </Badge>

      <Box sx={{ width: { xs: 150, sm: 200 }, flexShrink: 0 }}>
        <FacetSelect
          label="Sort by"
          value={filters.sort}
          onChange={filters.setSort}
          options={SORT_OPTIONS}
          // Sort always holds a value: 'recommended' is the default order,
          // not the absence of one, so there is no "Any" entry to offer.
          hideAnyOption
        />
      </Box>
    </Stack>
  );
}
