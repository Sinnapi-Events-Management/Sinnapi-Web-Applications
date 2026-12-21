import { Alert, Box } from '@sinnapi/ui';
import { useOfferClock } from '@sinnapi/ui/offers';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined';
import MarketplaceHero, {
  type HeroPoint,
} from '@/components/marketplace/organisms/MarketplaceHero';
import CategoryRail from '@/components/marketplace/organisms/CategoryRail';
import OffersResultsBar from './components/organisms/OffersResultsBar';
import OffersFilterSheet from './components/organisms/OffersFilterSheet';
import EndingSoonRail from './components/organisms/EndingSoonRail';
import OffersGrid from './components/organisms/OffersGrid';
import OfferActiveChips from './components/molecules/OfferActiveChips';
import { useOffers, type OffersState } from './hooks/useOffers';
import { OFFER_SORT_OPTIONS } from './schema/offers';

/** Facts only — each line is something the offers system actually does. */
const HERO_POINTS: HeroPoint[] = [
  { icon: LocalOfferOutlined, text: 'Every offer is on a published package' },
  { icon: EventAvailableOutlined, text: 'The end date is on every card' },
];

/** What the grid is, in words — the results bar's heading. */
function resultsHeading(o: OffersState): string {
  const category = o.categoryOptions.find((c) => c.value === o.filters.categoryKey);
  if (category) return `${category.label} offers`;
  if (o.search.query) return `Offers for “${o.search.query}”`;
  if (o.filters.sort !== 'recommended') {
    return OFFER_SORT_OPTIONS.find((s) => s.value === o.filters.sort)?.label ?? 'All offers';
  }
  return 'All offers';
}

/**
 * Every saving running on the platform right now (redesigned 2026-12-20 to
 * match Discover, user's answers):
 *
 *   hero search
 *   category pills with counts
 *   Ending soon rail (untouched page only)
 *   results bar: heading · count · location · sort  (Sort & filter sheet < md)
 *   applied-filter chips
 *   grid of offer cards + Load more
 *
 * Only offers with a published package behind them appear —
 * `search_public_offers` enforces that. The page composes; `useOffers` owns
 * the URL-mirrored filters, debounce and paging.
 */
export default function Offers() {
  const o = useOffers();
  const now = useOfferClock();
  const { filters, search, saved } = o;

  const clearAll = () => {
    filters.reset();
    search.clear();
  };

  return (
    <>
      <MarketplaceHero
        search={search}
        title="Offers & savings"
        subtitle="Live deals from vendors on Sinnapi. Save on a package before the offer closes."
        placeholder="Search offers, vendors or packages…"
        searchLabel="Search offers"
        points={HERO_POINTS}
      />

      <CategoryRail
        categories={o.categoryOptions}
        value={filters.categoryKey}
        onChange={filters.setCategory}
        counts={o.categoryCounts}
      />

      <EndingSoonRail
        offers={o.endingSoon.offers}
        isLoading={o.endingSoon.isLoading}
        isSaved={saved.isSaved}
        onToggleSave={saved.toggleSaved}
        now={now}
      />

      <OffersResultsBar
        filters={filters}
        regionOptions={o.regionOptions}
        heading={resultsHeading(o)}
        total={o.total}
        isLoading={o.isLoading}
        isRefreshing={o.isRefreshing}
        onOpenSheet={o.sheet.show}
      />

      <OfferActiveChips
        query={search.query ?? ''}
        categoryKey={filters.categoryKey}
        regionKey={filters.regionKey}
        categoryOptions={o.categoryOptions}
        regionOptions={o.regionOptions}
        onClearSearch={search.clear}
        onClearCategory={() => filters.setCategory('')}
        onClearRegion={() => filters.setRegion('')}
        onClearAll={clearAll}
      />

      {saved.saveError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Your saved vendors could not be updated. Check your connection and try again.
        </Alert>
      ) : null}

      <Box sx={{ minWidth: 0 }}>
        <OffersGrid
          offers={o.offers}
          total={o.total}
          error={o.error}
          isLoading={o.isLoading}
          isRefreshing={o.isRefreshing}
          isFiltered={o.isFiltered}
          hasMore={o.hasMore}
          isLoadingMore={o.isLoadingMore}
          onLoadMore={o.loadMore}
          onClearFilters={clearAll}
          isSaved={saved.isSaved}
          onToggleSave={saved.toggleSaved}
          now={now}
        />
      </Box>

      <OffersFilterSheet
        open={o.sheet.open}
        onClose={o.sheet.hide}
        filters={filters}
        regionOptions={o.regionOptions}
        total={o.total}
        isRefreshing={o.isRefreshing}
      />
    </>
  );
}
