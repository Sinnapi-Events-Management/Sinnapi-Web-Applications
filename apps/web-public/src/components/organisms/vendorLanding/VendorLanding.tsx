import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { Box, Button, Container, Grid, Typography } from '@sinnapi/ui/atoms';
import TuneRounded from '@mui/icons-material/TuneRounded';
import VendorCard from '@/components/molecules/vendorCard';
import EmptyState from '@/components/molecules/emptyState';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import { mutedSurface } from '@/lib/sx';
import type { VendorCardModel } from '@/lib/types';

type VendorLandingProps = {
  /** Small line above the title, e.g. "Category". */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Large mark beside the title (the category's line art). */
  mark?: ReactNode;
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
 * directory's language: a header with the facet's mark and live count, a rail
 * of sibling facets, the card grid, and one door into `/vendors` where the
 * full search toolbar lives.
 */
export default function VendorLanding({
  eyebrow,
  title,
  subtitle,
  mark,
  vendors,
  refineHref,
  rail,
  emptyTitle,
}: VendorLandingProps) {
  const count = vendors.length;

  return (
    <>
      <Box component="header" sx={{ ...mutedSurface, borderBottom: 1, borderColor: 'divider' }}>
        <Container sx={{ pt: { xs: 4, md: 6 }, pb: { xs: 3, md: 4 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 2, md: 3 } }}>
            {mark && (
              <Box
                data-reveal="scale"
                suppressHydrationWarning
                sx={{
                  flexShrink: 0,
                  width: { xs: 72, md: 104 },
                  height: { xs: 72, md: 104 },
                  borderRadius: { xs: '20px', md: '28px' },
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'primary.main',
                  color: 'secondary.light',
                  '& svg': { width: { xs: 48, md: 68 }, height: { xs: 48, md: 68 } },
                  '[data-mui-color-scheme="dark"] &': {
                    bgcolor: 'background.paper',
                    border: 1,
                    borderColor: 'divider',
                    color: 'secondary.main',
                  },
                }}
              >
                {mark}
              </Box>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="overline" color="primary">
                {eyebrow}
              </Typography>
              <Typography
                variant="h1"
                sx={{ fontSize: { xs: '2.1rem', md: '3rem' }, lineHeight: 1.1 }}
              >
                {title}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {count > 0 ? `${count} verified ${count === 1 ? 'vendor' : 'vendors'} · ` : ''}
                {subtitle}
              </Typography>
            </Box>
          </Box>
          {rail && <Box sx={{ mt: { xs: 3, md: 4 }, mx: { xs: -2, sm: 0 } }}>{rail}</Box>}
        </Container>
      </Box>

      <Container sx={{ py: { xs: 3, md: 5 } }}>
        {count === 0 ? (
          <EmptyState title={emptyTitle} ctaLabel="Browse all vendors" ctaHref="/vendors" />
        ) : (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2.5 }}>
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
