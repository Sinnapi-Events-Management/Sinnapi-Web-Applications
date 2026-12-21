import { Badge, Box, Button, CircularProgress, FacetSelect, Stack, Typography } from '@sinnapi/ui';
import TuneRounded from '@mui/icons-material/TuneRounded';
import type { MarketplaceOption } from '@/components/marketplace/types';
import type { OfferFilters } from '../../hooks/useOfferFilters';
import { OFFER_SORT_OPTIONS } from '../../schema/offers';

type Props = {
  filters: OfferFilters;
  regionOptions: MarketplaceOption[];
  heading: string;
  total: number;
  isLoading: boolean;
  isRefreshing: boolean;
  onOpenSheet: () => void;
};

/**
 * The line above the grid: what is listed and how many, then location and
 * sort. No sidebar (user's choice, 2026-12-20): offers are a short,
 * deadline-driven list, so two dropdowns are enough. Below `md` both move
 * into a bottom sheet behind one Filters button, and the bar sticks under the
 * app bar so it stays one tap away.
 */
export default function OffersResultsBar({
  filters,
  regionOptions,
  heading,
  total,
  isLoading,
  isRefreshing,
  onOpenSheet,
}: Props) {
  const changed = filters.activeCount + (filters.sort !== 'recommended' ? 1 : 0);
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      sx={{
        mb: 1.5,
        minWidth: 0,
        position: { xs: 'sticky', md: 'static' },
        top: { xs: 56, sm: 64 },
        zIndex: (t) => t.zIndex.appBar - 1,
        bgcolor: 'background.default',
        py: { xs: 1, md: 0 },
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
            {isLoading ? 'Loading offers…' : `${total} live ${total === 1 ? 'offer' : 'offers'}`}
          </Typography>
          {isRefreshing && !isLoading && (
            <CircularProgress size={12} color="inherit" aria-label="Updating" />
          )}
        </Stack>
      </Box>

      <Box sx={{ display: { xs: 'none', md: 'block' }, width: 200, flexShrink: 0 }}>
        <FacetSelect
          label="Location"
          value={filters.regionKey}
          onChange={filters.setRegion}
          options={regionOptions}
          anyLabel="Anywhere"
          disabled={regionOptions.length === 0}
        />
      </Box>
      <Box sx={{ display: { xs: 'none', md: 'block' }, width: 200, flexShrink: 0 }}>
        <FacetSelect
          label="Sort by"
          value={filters.sort}
          onChange={filters.setSort}
          options={OFFER_SORT_OPTIONS}
          hideAnyOption
        />
      </Box>

      <Badge
        color="secondary"
        badgeContent={changed}
        sx={{ display: { xs: 'inline-flex', md: 'none' }, flexShrink: 0 }}
      >
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<TuneRounded />}
          onClick={onOpenSheet}
          sx={{
            borderRadius: 999,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            height: 40,
          }}
        >
          Sort & filter
        </Button>
      </Badge>
    </Stack>
  );
}
