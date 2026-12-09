import { Box, Container } from '@sinnapi/ui/atoms';
import { sectionSurface, withAlpha } from '@sinnapi/ui/tokens';
import SectionHeading from '@/components/molecules/sectionHeading';
import ScrollReveal from '@/components/atoms/scrollReveal';
import type { VendorListingModel } from '@/lib/types';
import FeaturedVendorCard from './molecules/FeaturedVendorCard';
import FeaturedVendorsRail from './molecules/FeaturedVendorsRail';
import FeaturedVendorsGrid from './molecules/FeaturedVendorsGrid';

/**
 * Up to this many featured vendors sit still in an even row on desktop, since
 * they already fit side by side. Phones always get the moving rail once there
 * are two or more. Above it, the rail moves on desktop too.
 */
const RAIL_THRESHOLD = 3;

/**
 * Featured vendors spotlight — paid placements shown first on the default view.
 * Sits on a neutral stone band so it reads as its own tier,
 * directly under the page header: it is the first section of the page.
 *
 * With two or more vendors it is a looping rail that moves one vendor at a time
 * on its own (phones included), with arrows and dots. On desktop, up to
 * `RAIL_THRESHOLD` vendors sit still in a row instead; a single vendor is just
 * a still card everywhere. The cards stay server-rendered either way
 * and are passed into the layout as children.
 *
 * Server-rendered in full and handed to `VendorsBrowser` as a slot, which mounts
 * it only on the default view — a paid-placement rail has no business talking
 * over a visitor who has already told us what they're looking for.
 */
export default function VendorsFeatured({ vendors }: { vendors: VendorListingModel[] }) {
  if (vendors.length === 0) return null;

  const cards = vendors.map((vendor) => <FeaturedVendorCard key={vendor.id} vendor={vendor} />);

  return (
    <Box
      sx={{
        py: { xs: 4, md: 6 },
        // borderTop: '1px solid',
        // borderBottom: '1px solid',
        // Neutral stone, not a warm tint: the page header right above is the
        // ivory surface, and a second warm band beside it read as one block.
        // Stone is a hue step away (cool grey), so the two sections separate
        // without anything darker, and the white cards with gold frames carry
        // the "featured" accent on their own.
        // Half-strength stone over the page canvas (≈ #F0F0EE): light and airy,
        // yet still a cool step apart from the ivory header and the near-white
        // list below. The stone hairlines mark both edges.
        bgcolor: withAlpha(sectionSurface.stone, 0.25),
        borderColor: sectionSurface.stoneBorder,
        // Dark mode: the raised charcoal surface, between the canvas-dark
        // header and list around it.
        '[data-mui-color-scheme="dark"] &': { bgcolor: 'background.paper', borderColor: 'divider' },
      }}
    >
      <Container>
        <SectionHeading
          overline="Handpicked & verified"
          title="Featured vendors"
          subtitle="Verified vendors in the spotlight. Tap a card to see their photos, prices and reviews."
        />

        {vendors.length === 1 ? (
          // A single vendor has nothing to slide to: a still card, no carousel JS.
          <FeaturedVendorsGrid>{cards}</FeaturedVendorsGrid>
        ) : (
          // Reveal the rail as a whole: per-card reveals would leave off-screen
          // slides blank as they slide into view.
          <ScrollReveal>
            <FeaturedVendorsRail staticOnDesktop={vendors.length <= RAIL_THRESHOLD}>
              {cards}
            </FeaturedVendorsRail>
          </ScrollReveal>
        )}
      </Container>
    </Box>
  );
}
