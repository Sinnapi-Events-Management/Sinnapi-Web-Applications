import { Box, Container, Stack, Divider } from '@sinnapi/ui/atoms';
import { common, withAlpha } from '@sinnapi/ui/tokens';
import NavSearch from '@/components/organisms/navSearch';
import SocialLinks from '@/components/molecules/socialLinks';
import NavContactLinks from './NavContactLinks';

/**
 * Utility bar above the main navigation row: left-aligned discovery search, with
 * quick-contact links and social icons on the right (right cluster is desktop-only;
 * the search stays full-width on mobile).
 *
 * The bar is a solid brand-teal fill that reads as a distinct branded strip
 * above the main-nav row. Its surface is dark in both colour schemes, so the
 * inner controls always render in light-on-dark mode.
 *
 * The solid fill is scheme-specific: brand teal (`primary.main`, `#07504D`) in
 * light mode, and the charcoal canvas (`background.default`) in dark mode, where
 * it sits above the lighter charcoal nav row (`background.paper`) for a two-tier
 * contrast. Not pure black: a #000 strip next to charcoal surfaces reads as a
 * hole rather than a surface.
 * White text clears AA against both fills. The `data-mui-color-scheme` selector
 * resolves the CSS variables at paint time — no flash, no `theme =>` callback.
 */
export default function NavTopBar() {
  return (
    <Box
      sx={{
        // Phones get a single compact header row (search moves to an icon
        // there and to the bottom nav), so the strip starts at tablet width.
        display: { xs: 'none', md: 'block' },
        bgcolor: 'primary.main',
        borderBottom: 1,
        borderColor: withAlpha(common.black, 0.14),
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: 'background.default',
          borderColor: 'divider',
        },
      }}
    >
      <Container>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ gap: 2, py: 1 }}
        >
          <Box sx={{ flexGrow: { xs: 1, lg: 0 }, minWidth: 0, width: { xs: '100%', lg: 380 } }}>
            <NavSearch transparent sx={{ width: '100%' }} />
          </Box>

          <Stack
            direction="row"
            spacing={2.5}
            alignItems="center"
            sx={{ display: { xs: 'none', lg: 'flex' } }}
          >
            <NavContactLinks transparent />
            <Divider
              orientation="vertical"
              flexItem
              sx={{ borderColor: withAlpha(common.white, 0.22) }}
            />
            <SocialLinks
              spacing={0.5}
              iconSx={{
                color: withAlpha(common.white, 0.85),
                transition: 'color .2s ease',
                '&:hover': { color: 'common.white' },
              }}
            />
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
