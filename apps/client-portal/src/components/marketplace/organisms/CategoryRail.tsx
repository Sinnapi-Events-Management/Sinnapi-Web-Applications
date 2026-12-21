import { Box, Stack } from '@sinnapi/ui';
import type { MarketplaceOption } from '../types';
import CategoryPill from '../molecules/CategoryPill';
import RailArrows from '../molecules/RailArrows';
import { useScrollRail } from '../hooks/useScrollRail';

type Props = {
  categories: MarketplaceOption[];
  value: string;
  onChange: (next: string) => void;
  /** Matches per category under the other filters (own selection released). */
  counts?: Record<string, number>;
};

/**
 * Browse by category without typing: one swipeable row of pills, each with
 * its result count, "All" first. Shared by Discover and Offers. The counts
 * come from the same rule the grid uses, so a pill never promises results the
 * grid then can't show; a category
 * with none under the current filters is dimmed, not hidden, so the row
 * doesn't reshuffle under the client's thumb.
 *
 * Categories live here rather than in a sidebar: one control per filter, and
 * this one is the most used, so it gets the most visible spot on every screen.
 */
export default function CategoryRail({ categories, value, onChange, counts }: Props) {
  const rail = useScrollRail([categories.length]);
  if (categories.length === 0) return null;

  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ mb: { xs: 2, md: 2.5 }, minWidth: 0 }}
    >
      <Box sx={{ position: 'relative', flex: 1, minWidth: 0 }}>
        <Stack
          ref={rail.ref}
          role="radiogroup"
          aria-label="Category"
          direction="row"
          spacing={1}
          sx={{
            overflowX: 'auto',
            scrollSnapType: 'x proximity',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            py: 0.5,
            px: 0.25,
            // Fade the edge that has more behind it.
            maskImage: `linear-gradient(to right, ${rail.canBack ? 'transparent 0, #000 32px' : '#000 0'}, ${
              rail.canForward ? '#000 calc(100% - 32px), transparent 100%' : '#000 100%'
            })`,
          }}
        >
          <CategoryPill label="All" selected={!value} onClick={() => onChange('')} />
          {categories.map((category) => {
            const count = counts?.[category.value];
            const selected = category.value === value;
            return (
              <CategoryPill
                key={category.value}
                label={category.label}
                count={counts ? (count ?? 0) : undefined}
                selected={selected}
                disabled={Boolean(counts) && !count && !selected}
                onClick={() => onChange(selected ? '' : category.value)}
              />
            );
          })}
        </Stack>
      </Box>
      <RailArrows
        label="categories"
        canBack={rail.canBack}
        canForward={rail.canForward}
        onScroll={rail.scroll}
      />
    </Stack>
  );
}
