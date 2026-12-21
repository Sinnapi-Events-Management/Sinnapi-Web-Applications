import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@sinnapi/ui';
import RailArrows from '../molecules/RailArrows';
import { useScrollRail } from '../hooks/useScrollRail';

type Props<T> = {
  id: string;
  title: string;
  subtitle?: string;
  items: T[];
  isLoading: boolean;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Shown while loading, one per placeholder slot. */
  skeleton: ReactNode;
};

/** Card width in a rail: about 1.2 cards on a phone so the next one peeks in. */
const CARD_WIDTH = { xs: '82%', sm: 300 } as const;

/**
 * A titled, swipeable row of cards above a grid — Discover's "Featured
 * vendors", Offers' "Ending soon". Scroll-snaps on touch; arrow buttons for
 * mouse users. Renders nothing once loaded empty, so a page with nothing to
 * feature simply starts at its grid.
 */
export default function CardRail<T>({
  id,
  title,
  subtitle,
  items,
  isLoading,
  getKey,
  renderItem,
  skeleton,
}: Props<T>) {
  const rail = useScrollRail([items.length]);
  if (!isLoading && items.length === 0) return null;

  const labelId = `${id}-title`;

  return (
    <Box component="section" aria-labelledby={labelId} sx={{ mb: 3, minWidth: 0 }}>
      <Stack direction="row" alignItems="flex-end" spacing={1} sx={{ mb: 1.25 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={labelId} variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <RailArrows
          label={title.toLowerCase()}
          canBack={rail.canBack}
          canForward={rail.canForward}
          onScroll={rail.scroll}
        />
      </Stack>

      <Stack
        ref={rail.ref}
        direction="row"
        spacing={2}
        sx={{
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          // Room for the cards' hover lift and focus ring inside the clip.
          pt: 0.75,
          pb: 1.5,
          px: 0.5,
          mx: -0.5,
        }}
      >
        {isLoading
          ? Array.from({ length: 4 }, (_, index) => (
              <Box key={index} sx={{ flex: '0 0 auto', width: CARD_WIDTH }}>
                {skeleton}
              </Box>
            ))
          : items.map((item) => (
              <Box
                key={getKey(item)}
                sx={{ flex: '0 0 auto', width: CARD_WIDTH, scrollSnapAlign: 'start' }}
              >
                {renderItem(item)}
              </Box>
            ))}
      </Stack>
    </Box>
  );
}
