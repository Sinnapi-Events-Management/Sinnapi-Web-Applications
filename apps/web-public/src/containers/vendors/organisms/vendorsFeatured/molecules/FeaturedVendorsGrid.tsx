import type { ReactNode } from 'react';
import { Box } from '@sinnapi/ui/atoms';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';

/**
 * Still layout for a lone featured vendor: with one card there is nothing to
 * slide to, so no carousel JS is shipped. (Two or more use the rail, which
 * moves on phones and sits still on desktop up to `RAIL_THRESHOLD`.)
 *
 * Desktop keeps the three-column track, so a single card has the same width as
 * in a full row instead of stretching wide. Phones show it at 82% width, as in
 * the rail. The card reveals on scroll like every other section.
 */
export default function FeaturedVendorsGrid({ children }: { children: ReactNode[] }) {
  return (
    <Box
      role="list"
      aria-label="Featured vendors"
      sx={{
        display: { xs: 'flex', md: 'grid' },
        gridTemplateColumns: { md: 'repeat(3, minmax(0, 1fr))' },
        gap: 3,
        // Bleed to the screen edge on small screens so the swipe row uses the
        // full width, while the first card still lines up with the heading.
        mx: { xs: -2, sm: -3, md: 0 },
        px: { xs: 2, sm: 3, md: 0 },
        py: 1.5,
        overflowX: { xs: 'auto', md: 'visible' },
        scrollSnapType: { xs: 'x mandatory', md: 'none' },
        scrollPaddingInline: { xs: 16, sm: 24 },
        overscrollBehaviorX: 'contain',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {children.map((child, i) => (
        <ScrollReveal
          key={i}
          component="div"
          delay={staggerDelay(i)}
          // Kept within the row's 12px vertical padding: on a phone the row
          // scrolls sideways, and a longer lift would briefly overflow it.
          y={12}
          sx={{
            flex: { xs: '0 0 82%', sm: '0 0 46%', md: 'initial' },
            minWidth: 0,
            scrollSnapAlign: 'start',
            // Flex, so the card fills the cell and every card in the row ends
            // at the same height whatever its name or rating line holds.
            display: 'flex',
          }}
        >
          <Box role="listitem" sx={{ flex: 1, minWidth: 0 }}>
            {child}
          </Box>
        </ScrollReveal>
      ))}
    </Box>
  );
}
