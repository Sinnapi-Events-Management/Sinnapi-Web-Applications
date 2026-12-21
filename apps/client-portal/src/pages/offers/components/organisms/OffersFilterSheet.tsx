import { Box, Button, Drawer, IconButton, Stack, Typography } from '@sinnapi/ui';
import CloseRounded from '@mui/icons-material/CloseRounded';
import FilterSection from '@/components/marketplace/molecules/FilterSection';
import FilterOptionList from '@/components/marketplace/molecules/FilterOptionList';
import type { MarketplaceOption } from '@/components/marketplace/types';
import type { OfferFilters } from '../../hooks/useOfferFilters';
import { OFFER_SORT_OPTIONS } from '../../schema/offers';

type Props = {
  open: boolean;
  onClose: () => void;
  filters: OfferFilters;
  regionOptions: MarketplaceOption[];
  total: number;
  isRefreshing: boolean;
};

/**
 * Phones and small tablets: sort and location in a bottom sheet (thumb
 * reach). Changes apply live; the footer button only closes the sheet and
 * says how many offers are waiting. Categories stay on the pill rail.
 */
export default function OffersFilterSheet({
  open,
  onClose,
  filters,
  regionOptions,
  total,
  isRefreshing,
}: Props) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88vh' } }}
    >
      <Stack sx={{ maxHeight: '88vh' }}>
        <Box
          aria-hidden
          sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider', mx: 'auto', mt: 1 }}
        />
        <Stack
          direction="row"
          alignItems="center"
          sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider' }}
        >
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700, flex: 1 }}>
            Sort & filter
          </Typography>
          <IconButton aria-label="Close" onClick={onClose}>
            <CloseRounded />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: 'auto', px: 2 }}>
          <FilterSection title="Sort by" id="offers-sheet-sort">
            <FilterOptionList
              name="offer-sort"
              value={filters.sort === 'recommended' ? '' : filters.sort}
              onChange={(next) => filters.setSort(next || 'recommended')}
              // 'Recommended' is the list's "Any" row: it's the default order.
              options={OFFER_SORT_OPTIONS.filter((option) => option.value !== 'recommended')}
              anyLabel="Recommended"
            />
          </FilterSection>
          <FilterSection title="Location" id="offers-sheet-location">
            <FilterOptionList
              name="offer-region"
              value={filters.regionKey}
              onChange={filters.setRegion}
              options={regionOptions}
              anyLabel="Anywhere"
              previewCount={6}
            />
          </FilterSection>
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 2,
            pt: 1.5,
            pb: 'calc(12px + env(safe-area-inset-bottom, 0px))',
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Button
            color="inherit"
            variant="outlined"
            onClick={filters.reset}
            sx={{ flex: 1, borderRadius: 999 }}
          >
            Reset
          </Button>
          <Button variant="contained" onClick={onClose} sx={{ flex: 2, borderRadius: 999 }}>
            {isRefreshing ? 'Updating…' : `Show ${total} ${total === 1 ? 'offer' : 'offers'}`}
          </Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}
