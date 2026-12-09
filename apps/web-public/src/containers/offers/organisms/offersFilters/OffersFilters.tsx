import { Box } from '@sinnapi/ui/atoms';
import GridView from '@mui/icons-material/GridView';
import { CategoryLinkTile, CategoryScrollRail } from '@/components/molecules/categoryTile';
import type { CategoryOption } from '@/lib/types';
import { offersHref, type OffersQuery } from '../../utils/searchParams';

type Props = {
  categories: CategoryOption[];
  query: OffersQuery;
};

/**
 * The category filter: the same icon-tile rail as `/vendors`, but every tile
 * is a link.
 *
 * EVERY FILTER IS AN ANCHOR, NOT A CONTROL
 * That is the whole design of this page. A dropdown would be one URL with
 * hidden state; a row of links is one indexable URL per category, so
 * `/offers?category=photography` is a page a search engine can rank for
 * "photography offers" and a person can send to whoever they are planning
 * with. The tiles are server-rendered links, so the filter works before any
 * JavaScript has loaded, which on the connections this platform serves is
 * most of the time a visitor is looking at it. The shared
 * `CategoryScrollRail` only adds the scroll cues (swipe hint, edge fades,
 * progress bar, desktop arrows) on top.
 *
 * The selected tile is filled and announced (`aria-current`): a filtered page
 * that looks unfiltered is a page whose empty results read as "there is
 * nothing" rather than "there is nothing in photography".
 *
 * Selecting a category returns to page one. Carrying `page=3` into a narrower
 * set lands the reader on an empty page they did not ask for, which
 * `offersHref` prevents by simply not being given one.
 */
export default function OffersFilters({ categories, query }: Props) {
  if (categories.length === 0) return null;

  return (
    <Box sx={{ mb: { xs: 3, md: 4 } }}>
      <CategoryScrollRail
        ariaLabel="Filter offers by category"
        total={categories.length}
        selected={query.category ?? undefined}
      >
        <CategoryLinkTile
          href={offersHref({ q: query.q })}
          label="All"
          icon={GridView}
          active={!query.category}
        />
        {categories.map((category) => (
          <CategoryLinkTile
            key={category.id}
            href={offersHref({ q: query.q, category: category.key })}
            label={category.name}
            categoryKey={category.key}
            active={query.category === category.key}
          />
        ))}
      </CategoryScrollRail>
    </Box>
  );
}
