'use client';
import { useState } from 'react';
import { Box, Paper } from '@sinnapi/ui/atoms';
import {
  FilterDisclosure,
  FilterToggleButton,
  FILTER_DISCLOSURE_BREAKPOINT,
} from '@sinnapi/ui/molecules';
import { useMediaQuery, useTheme } from '@sinnapi/ui/system';
import type { CategoryOption, VendorFacetCounts } from '@/lib/types';
import { useVendorsFilters } from '../../hooks/useVendorsFilters';
import VendorsCategoryRail from '../vendorsCategoryRail';
import ToolbarSummary from './molecules/ToolbarSummary';
import ToolbarFacets from './molecules/ToolbarFacets';
import ActiveFilterChips from './atoms/ActiveFilterChips';

type VendorsToolbarProps = {
  loaded: number;
  total: number;
  facetCounts?: VendorFacetCounts;
  categories: CategoryOption[];
  isLoading: boolean;
};

const SHEET_ID = 'vendors-filter-sheet';

/**
 * Refinement toolbar, ordered by how easy each control is to use:
 *
 *   1. Category icons: one tap, recognisable pictures, no reading required.
 *   2. The count ("24 vendors") and Clear all.
 *   3. Region / Price / Rating / Sort. Inline on desktop. On a phone they sit
 *      behind one "Filters" button that opens a bottom sheet (the shared
 *      `FilterDisclosure`), so four dropdowns don't stand between the visitor
 *      and the vendors. The button carries a count of what's set inside it,
 *      and the chips below list every active filter, so nothing is set
 *      invisibly.
 *   4. Removable chips for whatever is narrowing the grid.
 *
 * The search box is not here; it lives in the page header, above Featured.
 *
 * Reads and writes the URL directly through `useVendorsFilters` rather than
 * taking filter state as props: the header's search box writes to the same
 * place. Counts flow *down* as props, because those belong to the grid's query
 * and this component only labels them.
 *
 * Filters apply the moment they change, in the sheet too: the grid behind it
 * updates live, and the sheet's button reads "Show N results" with the
 * current count, so closing it is never a guess.
 */
export default function VendorsToolbar({
  loaded,
  total,
  facetCounts,
  categories,
  isLoading,
}: VendorsToolbarProps) {
  const { params, activeFilters, setFacet, setSort, clearFacet, clearFacets, clearAll } =
    useVendorsFilters();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Same breakpoint as the shared kit, so the button and the sheet agree on
  // which side of the line they're on. Server-render and first paint assume
  // desktop; the phone controls are hidden by CSS until then, so nothing jumps.
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down(FILTER_DISCLOSURE_BREAKPOINT));

  // Only what the sheet holds: category has its own icon row and search its
  // own box, both always visible.
  const sheetFilters = [params.region, params.price, params.rating].filter(Boolean).length;

  const facets = (stacked: boolean) => (
    <ToolbarFacets
      params={params}
      facetCounts={facetCounts}
      onFacetChange={setFacet}
      onSortChange={setSort}
      stacked={stacked}
    />
  );

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: { xs: 3, md: 4 } }}>
      <VendorsCategoryRail categories={categories} facetCounts={facetCounts} />

      <Box sx={{ mt: { xs: 1.5, md: 2 } }}>
        <ToolbarSummary
          loaded={loaded}
          total={total}
          activeFilters={activeFilters}
          isLoading={isLoading}
          onClear={clearAll}
          action={
            <Box sx={{ display: { xs: 'block', [FILTER_DISCLOSURE_BREAKPOINT]: 'none' } }}>
              <FilterToggleButton
                open={sheetOpen}
                onToggle={() => setSheetOpen((open) => !open)}
                activeCount={sheetFilters}
                controls={SHEET_ID}
              />
            </Box>
          }
        />
      </Box>

      <Box
        sx={{
          display: { xs: 'none', [FILTER_DISCLOSURE_BREAKPOINT]: 'block' },
          mt: 2,
        }}
      >
        {facets(false)}
      </Box>

      {/* Mounted only on a phone, so the facets never render twice. A sheet
          left open while the window widens simply closes into the inline row. */}
      {isCompact && (
        <FilterDisclosure
          id={SHEET_ID}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          activeCount={sheetFilters}
          onClear={() => clearFacets(['region', 'price', 'rating'])}
          resultCount={isLoading ? undefined : total}
        >
          {facets(true)}
        </FilterDisclosure>
      )}

      <ActiveFilterChips params={params} onRemove={clearFacet} />
    </Paper>
  );
}
