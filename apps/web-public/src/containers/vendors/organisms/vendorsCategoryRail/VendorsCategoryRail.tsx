'use client';
import { Box, IconButton, Stack, Typography } from '@sinnapi/ui/atoms';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import GridView from '@mui/icons-material/GridView';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import type { CategoryOption, VendorFacetCounts } from '@/lib/types';
import { useVendorsFilters } from '../../hooks/useVendorsFilters';
import { useCategoryRail } from './hooks/useCategoryRail';
import CategoryTile from './molecules/CategoryTile';

type VendorsCategoryRailProps = {
  categories: CategoryOption[];
  facetCounts?: VendorFacetCounts;
};

/**
 * Edge fade, applied only on a side that actually has more to scroll to. A
 * fade on both sides at all times dimmed the "All" tile at rest, where there is
 * nothing to the left, and made it look cut off.
 */
function edgeFade(start: boolean, end: boolean): string {
  if (!start && !end) return 'none';
  const left = start ? 'transparent, #000 32px' : '#000, #000';
  const right = end ? '#000 calc(100% - 32px), transparent' : '#000, #000';
  return `linear-gradient(to right, ${left}, ${right})`;
}

/**
 * Phones fit about four tiles; past that the row always scrolls there, so the
 * swipe hint is rendered from the server (its height is reserved on first
 * paint and nothing shifts when the script starts).
 */
const PHONE_FITS = 3;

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
 * "It scrolls" cues, layered (Chrome's scrollability-hints guidance, NN/g on
 * horizontal scrolling):
 * - the last tile peeks past the edge, with an edge fade on whichever side has
 *   more;
 * - phones: a plain line above the row, "Swipe to see all 13 categories →".
 *   It fades out once the visitor has swiped (its space is kept, so the tiles
 *   don't jump under their finger);
 * - a short progress bar under the row showing how much is left, on every
 *   screen, hidden when everything already fits;
 * - desktop: arrow buttons that appear only when there is something to scroll to.
 */
export default function VendorsCategoryRail({ categories, facetCounts }: VendorsCategoryRailProps) {
  const { params, setFacet } = useVendorsFilters();
  const { railRef, progressRef, edges, interacted, markInteracted, measure, scrollByPage } =
    useCategoryRail(params.category);

  if (categories.length === 0) return null;

  const counts = facetCounts?.category;
  const select = (key: string) => setFacet('category', params.category === key ? '' : key);

  return (
    <Box
      component="nav"
      aria-label="Browse vendors by category"
      sx={{ position: 'relative', mx: { xs: -2, sm: 0 } }}
    >
      {categories.length > PHONE_FITS && (
        <Stack
          aria-hidden
          direction="row"
          spacing={0.5}
          alignItems="center"
          sx={{
            display: { xs: 'flex', md: 'none' },
            px: { xs: 2, sm: 0 },
            mb: 0.5,
            color: 'text.secondary',
            opacity: interacted ? 0 : 1,
            transition: 'opacity .4s ease',
          }}
        >
          <Typography component="span" sx={{ fontSize: 15, fontWeight: 600 }}>
            Swipe to see all {categories.length} categories
          </Typography>
          <ArrowForwardRounded
            sx={{
              fontSize: 18,
              color: 'primary.main',
              // A gentle nudge in the direction to swipe. Still for
              // reduced-motion visitors.
              animation: 'categoryHintNudge 1.6s ease-in-out infinite',
              '@keyframes categoryHintNudge': {
                '0%, 100%': { transform: 'translateX(0)' },
                '50%': { transform: 'translateX(5px)' },
              },
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              '[data-mui-color-scheme="dark"] &': { color: 'primary.light' },
            }}
          />
        </Stack>
      )}

      <Box
        ref={railRef}
        onScroll={measure}
        onTouchStart={markInteracted}
        onPointerDown={markInteracted}
        onWheel={markInteracted}
        role="group"
        sx={{
          display: 'flex',
          gap: { xs: 1, md: 1.5 },
          py: 1,
          overflowX: 'auto',
          px: { xs: 2, sm: 0 },
          scrollSnapType: 'x proximity',
          overscrollBehaviorX: 'contain',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          WebkitMaskImage: edgeFade(edges.start, edges.end),
          maskImage: edgeFade(edges.start, edges.end),
        }}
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
      </Box>

      {/* How much of the row is left: a short track under the tiles, centred.
          Width and position are written by the hook on scroll. */}
      <Box
        aria-hidden
        sx={{
          width: { xs: 96, md: 128 },
          height: 4,
          mx: 'auto',
          mt: 1,
          borderRadius: 999,
          overflow: 'hidden',
          bgcolor: 'divider',
        }}
      >
        <Box
          ref={progressRef}
          sx={{
            height: '100%',
            width: '30%',
            borderRadius: 999,
            bgcolor: 'primary.main',
            transition: 'width .2s ease',
            '[data-mui-color-scheme="dark"] &': { bgcolor: 'primary.light' },
          }}
        />
      </Box>

      {(['start', 'end'] as const).map((side) =>
        edges[side] ? (
          <IconButton
            key={side}
            size="small"
            aria-label={side === 'start' ? 'Scroll categories left' : 'Scroll categories right'}
            onClick={() => scrollByPage(side === 'start' ? -1 : 1)}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              position: 'absolute',
              top: 52,
              [side === 'start' ? 'left' : 'right']: -12,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: 1,
              '&:hover': { bgcolor: 'background.paper' },
            }}
          >
            {side === 'start' ? (
              <ChevronLeft fontSize="small" />
            ) : (
              <ChevronRight fontSize="small" />
            )}
          </IconButton>
        ) : null,
      )}
    </Box>
  );
}
