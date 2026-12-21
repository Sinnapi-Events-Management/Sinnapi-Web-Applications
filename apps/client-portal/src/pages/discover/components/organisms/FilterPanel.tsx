import { Box, Button, FormControlLabel, Stack, Switch, Typography } from '@sinnapi/ui';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import StarRounded from '@mui/icons-material/StarRounded';
import type { VendorFacetCounts } from '@/lib/types';
import type { VendorFilters } from '../../hooks/useVendorFilters';
import {
  LOCATION_PREVIEW_COUNT,
  PRICE_OPTIONS,
  RATING_OPTIONS,
  type FilterOption,
} from '../../schema/filters';
import FilterSection from '@/components/marketplace/molecules/FilterSection';
import FilterOptionList from '@/components/marketplace/molecules/FilterOptionList';

type Props = {
  filters: VendorFilters;
  regions: FilterOption[];
  facetCounts?: VendorFacetCounts;
  savedCount: number;
  /** Hide the panel's own title, when the drawer header already says "Filters". */
  hideHeader?: boolean;
};

/**
 * Every filter except category (which has the rail): Saved only, Location,
 * Price, Rating. Rendered in the sticky sidebar from `lg` and inside the
 * drawer below it — one component, so the two can never offer different
 * filters. Each change writes the URL at once; nothing waits for an Apply.
 */
export default function FilterPanel({
  filters,
  regions,
  facetCounts,
  savedCount,
  hideHeader,
}: Props) {
  return (
    <Box>
      {!hideHeader && (
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pb: 0.5 }}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            Filters
          </Typography>
          {filters.isActive && (
            <Button size="small" color="inherit" onClick={filters.reset} sx={{ fontWeight: 600 }}>
              Clear all
            </Button>
          )}
        </Stack>
      )}

      <Box sx={{ py: 1.5 }}>
        <FormControlLabel
          sx={{ mx: 0, width: '100%', justifyContent: 'space-between' }}
          labelPlacement="start"
          control={
            <Switch
              color="secondary"
              checked={filters.savedOnly}
              onChange={(_, checked) => filters.setSavedOnly(checked)}
            />
          }
          label={
            <Stack direction="row" spacing={0.75} alignItems="center">
              <FavoriteRounded sx={{ fontSize: 18, color: '#E11D48' }} aria-hidden />
              <Typography variant="body2" fontWeight={600}>
                Saved only
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontVariantNumeric: 'lining-nums' }}
              >
                ({savedCount})
              </Typography>
            </Stack>
          }
        />
      </Box>

      <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
        <FilterSection title="Location" id="discover-filter-location">
          <FilterOptionList
            name="region"
            value={filters.values.region}
            onChange={(next) => filters.setFacet('region', next)}
            options={regions}
            counts={facetCounts?.region}
            anyLabel="Anywhere"
            previewCount={LOCATION_PREVIEW_COUNT}
          />
        </FilterSection>

        <FilterSection title="Starting price" id="discover-filter-price">
          <FilterOptionList
            name="price"
            value={filters.values.price}
            onChange={(next) => filters.setFacet('price', next)}
            options={PRICE_OPTIONS}
            anyLabel="Any price"
          />
        </FilterSection>

        <FilterSection title="Rating" id="discover-filter-rating">
          <FilterOptionList
            name="rating"
            value={filters.values.rating}
            onChange={(next) => filters.setFacet('rating', next)}
            options={RATING_OPTIONS}
            anyLabel="Any rating"
            renderLabel={(option) => (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                <StarRounded sx={{ fontSize: 16, color: '#E0A100' }} aria-hidden />
                {option.label.replace(' ★', '')}
              </Box>
            )}
          />
        </FilterSection>
      </Box>
    </Box>
  );
}
