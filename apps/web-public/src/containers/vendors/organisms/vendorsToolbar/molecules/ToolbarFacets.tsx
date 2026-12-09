'use client';
import { Grid, TextField, MenuItem } from '@sinnapi/ui/atoms';
import type { VendorFacetCounts } from '@/lib/types';
import {
  REGION_OPTIONS,
  PRICE_OPTIONS,
  RATING_OPTIONS,
  SORT_OPTIONS,
  DEFAULT_SORT,
} from '../../../utils/options';
import type { FacetKey, VendorsSearchParams } from '../../../utils/searchParams';
import FacetSelect from '@/components/molecules/facetSelect';

type ToolbarFacetsProps = {
  params: VendorsSearchParams;
  facetCounts?: VendorFacetCounts;
  onFacetChange: (key: FacetKey, value: string) => void;
  onSortChange: (value: string) => void;
  /**
   * One full-width control per row, for the phone filter sheet: big targets,
   * read top to bottom, nothing squeezed into half a screen.
   */
  stacked?: boolean;
};

/**
 * The control row: three narrowing facets plus the sort order. Category is not
 * here — it lives in the icon row at the top of the toolbar
 * (`VendorsCategoryRail`). Inline on desktop; inside the filter sheet, stacked,
 * on phones.
 *
 * Only region carries counts — it maps to a discrete reference table the RPC
 * can group by. Price and rating are continuous bands, where counting
 * every option costs a scan per band for a number that changes as vendors
 * re-price; they're left uncounted rather than shown stale.
 *
 * Sort sits last and visually apart because it doesn't narrow anything — mixing
 * it into the facet row invites the reading that it does.
 */
export default function ToolbarFacets({
  params,
  facetCounts,
  onFacetChange,
  onSortChange,
  stacked = false,
}: ToolbarFacetsProps) {
  // Stacked: every control a full row. Inline (desktop): one row of four.
  const span = (md: number) => (stacked ? { xs: 12 } : { xs: 6, md });

  return (
    <Grid container spacing={stacked ? 2.5 : 2} alignItems="center">
      <Grid item {...span(3)}>
        <FacetSelect
          label="Region"
          allLabel="All regions"
          options={REGION_OPTIONS}
          value={params.region}
          counts={facetCounts?.region}
          onChange={(value) => onFacetChange('region', value)}
        />
      </Grid>
      <Grid item {...span(2.5)}>
        <FacetSelect
          label="Price"
          allLabel="Any price"
          options={PRICE_OPTIONS}
          value={params.price}
          onChange={(value) => onFacetChange('price', value)}
        />
      </Grid>
      <Grid item {...span(2.5)}>
        <FacetSelect
          label="Rating"
          allLabel="Any rating"
          options={RATING_OPTIONS}
          value={params.rating}
          onChange={(value) => onFacetChange('rating', value)}
        />
      </Grid>
      <Grid item {...(stacked ? { xs: 12 } : { xs: 12, md: 4 })}>
        <TextField
          label="Sort by"
          select
          fullWidth
          size="small"
          value={params.sort ?? DEFAULT_SORT}
          onChange={(event) => onSortChange(event.target.value)}
        >
          {SORT_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
    </Grid>
  );
}
