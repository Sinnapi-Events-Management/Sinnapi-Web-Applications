'use client';
import type { ReactNode } from 'react';
import { Box, IconButton, Stack, Typography } from '@sinnapi/ui/atoms';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { tileRailSx } from './categoryTileSx';
import { useCategoryRail } from './useCategoryRail';

type CategoryScrollRailProps = {
  /** The tiles: buttons that filter in place, or links to filtered URLs. */
  children: ReactNode;
  /** Accessible name of the `<nav>`, e.g. "Browse vendors by category". */
  ariaLabel: string;
  /** How many categories the row holds, for the phone swipe hint. */
  total: number;
  /** Key of the selected category; the rail scrolls it into view when it changes. */
  selected?: string;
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
 * The scrolling shell around a row of category tiles, shared by `/vendors`
 * (button tiles that filter in place) and `/offers` (link tiles, one URL per
 * category). The tiles are children, so each page keeps its own tile type and
 * the look and scroll cues stay identical.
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
 *
 * Tiles rendered from the server stay real links before this script loads;
 * the cues are an enhancement on top.
 */
export default function CategoryScrollRail({
  children,
  ariaLabel,
  total,
  selected,
}: CategoryScrollRailProps) {
  const { railRef, progressRef, edges, interacted, markInteracted, measure, scrollByPage } =
    useCategoryRail(selected);

  return (
    <Box
      component="nav"
      aria-label={ariaLabel}
      sx={{ position: 'relative', mx: { xs: -2, sm: 0 } }}
    >
      {total > PHONE_FITS && (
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
            Swipe to see all {total} categories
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
          ...tileRailSx,
          px: { xs: 2, sm: 0 },
          WebkitMaskImage: edgeFade(edges.start, edges.end),
          maskImage: edgeFade(edges.start, edges.end),
        }}
      >
        {children}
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
