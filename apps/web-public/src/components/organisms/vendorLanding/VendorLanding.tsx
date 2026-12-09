import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { Box, Button, Container, Grid, Typography } from '@sinnapi/ui/atoms';
import TuneRounded from '@mui/icons-material/TuneRounded';
import VendorCard from '@/components/molecules/vendorCard';
import EmptyState from '@/components/molecules/emptyState';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import PageHero from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import type { VendorCardModel } from '@/lib/types';

type VendorLandingProps = {
  title: string;
  /** One line about the page, shown above the grid (it's also the page's SEO copy). */
  subtitle: string;
  vendors: VendorCardModel[];
  /** The full `/vendors` view with this facet preselected. */
  refineHref: string;
  /** Sibling-page rail (other categories / regions). */
  rail?: ReactNode;
  emptyTitle: string;
};

/**
 * Shared body for the indexable `/vendors/category/*` and `/vendors/region/*`
 * landing pages. They stay real pages (they're in the sitemap) but speak the
 * directory's language: the shared `PageHero` with the live count as its
 * first tick, a rail of sibling facets, the card grid, and one door into
 * `/vendors` where the full search toolbar lives.
 */
export default function VendorLanding({
  title,
  subtitle,
  vendors,
  refineHref,
  rail,
  emptyTitle,
}: VendorLandingProps) {
  const count = vendors.length;

  return (
    <>
      <PageHero
        title={title}
        ticks={[
          count > 0 ? `${count} verified ${count === 1 ? 'vendor' : 'vendors'}` : 'Verified vendors',
          'Free to compare',
          'Free quotes',
        ]}
        image={IMAGES.gownBeaded}
        imagePosition="50% 30%"
      />

      {rail && (
        <Container sx={{ pt: { xs: 3, md: 4 } }}>
          <Box sx={{ mx: { xs: -2, sm: 0 } }}>{rail}</Box>
        </Container>
      )}

      <Container sx={{ py: { xs: 3, md: 5 } }}>
        {count === 0 ? (
          <EmptyState title={emptyTitle} ctaLabel="Browse all vendors" ctaHref="/vendors" />
        ) : (
          <>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                mb: 2.5,
              }}
            >
              <Typography color="text.secondary">{subtitle}</Typography>
              <Button
                component={NextLink}
                href={refineHref}
                variant="outlined"
                color="primary"
                startIcon={<TuneRounded />}
              >
                Refine with filters
              </Button>
            </Box>
            <Grid container spacing={3}>
              {vendors.map((v, i) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={v.id}>
                  <ScrollReveal delay={staggerDelay(i % 8)} sx={{ height: '100%' }}>
                    <VendorCard vendor={v} />
                  </ScrollReveal>
                </Grid>
              ))}
            </Grid>
          </>
        )}
      </Container>
    </>
  );
}
