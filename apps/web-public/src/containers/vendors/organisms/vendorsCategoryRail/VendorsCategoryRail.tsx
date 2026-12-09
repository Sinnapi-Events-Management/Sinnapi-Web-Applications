'use client';
import GridView from '@mui/icons-material/GridView';
import { CategoryScrollRail } from '@/components/molecules/categoryTile';
import type { CategoryOption, VendorFacetCounts } from '@/lib/types';
import { useVendorsFilters } from '../../hooks/useVendorsFilters';
import CategoryTile from './molecules/CategoryTile';

type VendorsCategoryRailProps = {
  categories: CategoryOption[];
  facetCounts?: VendorFacetCounts;
};

/**
 * Browse-by-category row: an "All" tile then one icon tile per category, in a
 * single swipeable line. Replaces the Category dropdown — with 58 categories a
 * select is a scroll-and-squint list, whereas a row of recognisable icons is
 * scannable and one tap.
 *
 * Writes the same `category` facet the dropdown did, through the same hook, so
 * counts, URLs, chips, prefetch and the hero shortcuts keep working untouched.
 * Tapping the active tile clears it (a selection is never a one-way door).
 *
 * The scrolling shell and its "it scrolls" cues are the shared
 * `CategoryScrollRail`, which `/offers` uses too.
 */
export default function VendorsCategoryRail({ categories, facetCounts }: VendorsCategoryRailProps) {
  const { params, setFacet } = useVendorsFilters();

  if (categories.length === 0) return null;

  const counts = facetCounts?.category;
  const select = (key: string) => setFacet('category', params.category === key ? '' : key);

  return (
    <CategoryScrollRail
      ariaLabel="Browse vendors by category"
      total={categories.length}
      selected={params.category}
    >
      <CategoryTile
        label="All"
        icon={GridView}
        active={!params.category}
        onClick={() => setFacet('category', '')}
      />
      {categories.map((category) => {
        const active = params.category === category.key;
        const count = counts ? (counts[category.key] ?? 0) : undefined;
        return (
          <CategoryTile
            key={category.key}
            label={category.name}
            categoryKey={category.key}
            active={active}
            count={count}
            disabled={count === 0 && !active}
            onClick={() => select(category.key)}
          />
        );
      })}
    </CategoryScrollRail>
  );
}
