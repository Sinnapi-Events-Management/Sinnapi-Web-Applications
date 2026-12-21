import { Alert, Box } from '@sinnapi/ui';
import VendorRequestDialogs from '@/components/vendor/components/organisms/VendorRequestDialogs';
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import MarketplaceHero, {
  type HeroPoint,
} from '@/components/marketplace/organisms/MarketplaceHero';
import CategoryRail from '@/components/marketplace/organisms/CategoryRail';
import DiscoverFilters from './components/organisms/DiscoverFilters';
import FeaturedRail from './components/organisms/FeaturedRail';
import ResultsBar from './components/organisms/ResultsBar';
import DiscoverResults from './components/organisms/DiscoverResults';
import ActiveFilterChips from './components/molecules/ActiveFilterChips';
import { PRICE_OPTIONS, RATING_OPTIONS, SIDEBAR_BREAKPOINT } from './schema/filters';
import { useDiscover, type DiscoverState } from './hooks/useDiscover';

/** Facts only — each line is something the platform actually does. */
const HERO_POINTS: HeroPoint[] = [
  { icon: VerifiedUserOutlined, text: 'Every vendor approved by Sinnapi' },
  { icon: LockOutlined, text: 'Pay safely through escrow' },
];

/** What the list under the rail is, in words — the results bar's heading. */
function resultsHeading(d: DiscoverState): string {
  if (d.filters.savedOnly) return 'Your saved vendors';
  const category = d.options.categories.find((c) => c.value === d.filters.values.category);
  if (category) return category.label;
  if (d.search.query) return `Results for “${d.search.query}”`;
  return d.isBelowFeatured ? 'More vendors' : 'All vendors';
}

/**
 * Vendor discovery (redesigned 2026-12-20, user's answers):
 *
 *   hero search
 *   category rail (pills with counts)
 *   ┌ sticky filter sidebar (lg+) ┬ featured rail (untouched page only)
 *   │ saved · location · price ·  │ results bar (count, sort, Filters < lg)
 *   │ rating                      │ applied-filter chips
 *   └─────────────────────────────┴ card grid + load more
 *
 * Below `lg` the sidebar moves into a drawer (bottom sheet on phones). Search,
 * filters, sort and paging all resolve server-side and live in the URL (see
 * `useDiscover`), so this composes the pieces and holds no state itself.
 */
export default function Discover() {
  const d = useDiscover();
  const { filters, search, cardActions } = d;

  const clearAll = () => {
    filters.reset();
    search.clear();
  };

  // While the rail shows, the grid leaves featured vendors out; the drawer's
  // "Show N vendors" counts the whole page, so add them back.
  const pageTotal = d.total + (d.isBelowFeatured ? d.featured.vendors.length : 0);

  return (
    <>
      <MarketplaceHero
        search={search}
        title="Find the right vendors for your event"
        subtitle="Compare approved providers, save the ones you like, and request a quote in a few taps."
        placeholder="Search vendors, services or towns…"
        searchLabel="Search vendors"
        points={HERO_POINTS}
      />

      <CategoryRail
        categories={d.options.categories}
        value={filters.values.category}
        onChange={(next) => filters.setFacet('category', next)}
        counts={d.facetCounts?.category}
      />

      <Box
        sx={{
          display: { xs: 'block', [SIDEBAR_BREAKPOINT]: 'grid' },
          gridTemplateColumns: { [SIDEBAR_BREAKPOINT]: '272px minmax(0, 1fr)' },
          gap: { [SIDEBAR_BREAKPOINT]: 3 },
          alignItems: 'start',
        }}
      >
        <DiscoverFilters
          filters={filters}
          regions={d.options.regions}
          facetCounts={d.facetCounts}
          savedCount={cardActions.savedCount}
          drawerOpen={d.filtersDrawer.open}
          onDrawerClose={d.filtersDrawer.hide}
          total={pageTotal}
          isRefreshing={d.isRefreshing}
        />

        <Box sx={{ minWidth: 0 }}>
          <FeaturedRail
            vendors={d.featured.vendors}
            isLoading={d.featured.isLoading}
            actions={cardActions}
          />

          <ResultsBar
            filters={filters}
            heading={resultsHeading(d)}
            total={d.total}
            isLoading={d.isLoading}
            isRefreshing={d.isRefreshing}
            onOpenFilters={d.filtersDrawer.show}
          />

          <ActiveFilterChips
            query={search.query ?? ''}
            values={filters.values}
            savedOnly={filters.savedOnly}
            options={{
              category: d.options.categories,
              region: d.options.regions,
              price: PRICE_OPTIONS,
              rating: RATING_OPTIONS,
            }}
            onRemove={filters.setFacet}
            onClearSearch={search.clear}
            onClearSaved={() => filters.setSavedOnly(false)}
            onClearAll={clearAll}
          />

          {cardActions.saveError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              Your saved vendors could not be updated. Check your connection and try again.
            </Alert>
          ) : null}

          <DiscoverResults
            vendors={d.vendors}
            total={d.total}
            error={d.error}
            isLoading={d.isLoading}
            isRefreshing={d.isRefreshing}
            isFiltered={d.isFiltered}
            savedOnly={filters.savedOnly}
            hasMore={d.hasMore}
            isLoadingMore={d.isLoadingMore}
            onLoadMore={d.loadMore}
            onClearFilters={clearAll}
            actions={cardActions}
          />
        </Box>
      </Box>

      {/* One quote dialog for every card — the same form the profile page uses. */}
      <VendorRequestDialogs
        vendorId={cardActions.quoteTarget?.id ?? ''}
        open={cardActions.quoteDialog}
        onClose={cardActions.closeQuote}
      />
    </>
  );
}
