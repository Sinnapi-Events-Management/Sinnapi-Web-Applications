'use client';
import type { ReactNode } from 'react';
import { Box, IconButton, Stack } from '@sinnapi/ui/atoms';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import RailNavButton from '@/containers/home/organisms/featuredVendors/atoms/RailNavButton';
import RailDots from '@/containers/home/organisms/featuredVendors/atoms/RailDots';
import { useVendorsFeaturedCarousel } from '../hooks/useVendorsFeaturedCarousel';

/**
 * Above this many vendors the dots stop being a readable position cue (one per
 * vendor, since the rail steps one at a time) and become a smear; the arrows
 * and swiping still cover navigation.
 */
const MAX_DOTS = 10;

/** Slide width per breakpoint; a sliver of the next card stays visible as a scroll cue. */
const SLIDE_WIDTH = { xs: '82%', sm: '46%', md: '32%', lg: '24%' };
/** A few vendors sitting still on desktop: an even row of three. */
const STATIC_SLIDE_WIDTH = { xs: '82%', sm: '46%', md: '33.333%' };

/** Phone arrow: a real 44px target, on the raised surface in both schemes. */
function PhoneArrow({
  direction,
  disabled,
  onClick,
}: {
  direction: 'prev' | 'next';
  disabled: boolean;
  onClick: () => void;
}) {
  const isPrev = direction === 'prev';
  return (
    <IconButton
      aria-label={isPrev ? 'Previous featured vendor' : 'Next featured vendor'}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: 44,
        height: 44,
        flexShrink: 0,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        boxShadow: 1,
        '&:hover': { bgcolor: 'background.paper' },
        '&.Mui-disabled': { opacity: 0.4, bgcolor: 'background.paper' },
      }}
    >
      {isPrev ? <ChevronLeft /> : <ChevronRight />}
    </IconButton>
  );
}

/**
 * The featured rail: moves one vendor at a time, on its own, and pauses while
 * the visitor touches, hovers or tabs into it (see `useVendorsFeaturedCarousel`).
 * Slides are passed as children so the (server rendered) vendor cards stay on
 * the server; this component only owns motion. Gap is applied as per-slide
 * padding rather than flex `gap` so embla's loop can measure slide distances.
 *
 * Controls differ by screen:
 * - Desktop: round arrows on the rail's edges, dots underneath.
 * - Phone/tablet: a row just above the cards — dots left, ◀ ▶ right. Below the
 *   cards they were easy to miss (visitors stop reading at the card); over the
 *   cards they would cover the photo and name. Above, they're the first thing
 *   seen after the heading and are clearly separate from the slides.
 *
 * `staticOnDesktop` (three vendors or fewer): from `md` up the rail is switched
 * off and the cards sit still in an even row with no controls; phones still get
 * the moving rail.
 */
export default function FeaturedVendorsRail({
  children,
  staticOnDesktop = false,
}: {
  children: ReactNode[];
  staticOnDesktop?: boolean;
}) {
  const { emblaRef, selectedIndex, pageCount, canScroll, scrollPrev, scrollNext, scrollTo } =
    useVendorsFeaturedCarousel({ staticOnDesktop });

  const dots =
    pageCount <= MAX_DOTS ? (
      <RailDots count={pageCount} selectedIndex={selectedIndex} onSelect={scrollTo} />
    ) : null;

  return (
    <Box sx={{ position: 'relative' }}>
      <RailNavButton direction="prev" disabled={!canScroll.prev} onClick={scrollPrev} />

      {/* Phone/tablet: controls ABOVE the cards — dots on the left, ◀ ▶ on the
          right — so they're seen before the cards, not missed below them.
          Rendered from the server whenever there are two or more vendors, so
          the row's height is reserved on first paint: appearing only once the
          carousel script starts would shove the cards down a beat later. */}
      {children.length > 1 && (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={2}
          sx={{
            display: { xs: 'flex', md: 'none' },
            mb: 0.5,
            // RailDots is centred with a top margin for the desktop layout.
            '& .MuiStack-root': { mt: 0, justifyContent: 'flex-start' },
          }}
        >
          <Box sx={{ minWidth: 0 }}>{dots}</Box>
          <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
            <PhoneArrow direction="prev" disabled={!canScroll.prev} onClick={scrollPrev} />
            <PhoneArrow direction="next" disabled={!canScroll.next} onClick={scrollNext} />
          </Stack>
        </Stack>
      )}

      <Box
        ref={emblaRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured vendors"
        sx={{
          overflow: 'hidden',
          py: 1.5,
          // Still row on desktop: let the cards' hover lift and shadow show.
          ...(staticOnDesktop && { overflow: { xs: 'hidden', md: 'visible' } }),
        }}
      >
        {/* Pulled out by half a gap on both sides, so the first and last
            cards line up with the heading's edges. */}
        <Box sx={{ display: 'flex', mx: -1.5 }}>
          {children.map((child, i) => (
            <Box
              key={i}
              sx={{
                flex: '0 0 auto',
                width: staticOnDesktop ? STATIC_SLIDE_WIDTH : SLIDE_WIDTH,
                minWidth: 0,
                pl: 1.5,
                pr: 1.5,
              }}
            >
              {child}
            </Box>
          ))}
        </Box>
      </Box>

      <RailNavButton direction="next" disabled={!canScroll.next} onClick={scrollNext} />

      {/* Desktop: dots alone (the arrows are on the edges). */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>{dots}</Box>

    </Box>
  );
}
