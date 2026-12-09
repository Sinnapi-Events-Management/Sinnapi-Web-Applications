'use client';
import { useState } from 'react';
import NextLink from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Container, Box, Button, IconButton, Stack } from '@sinnapi/ui/atoms';
import { PrimaryButton, ThemeToggle } from '@sinnapi/ui/molecules';
import { AppBar, Toolbar } from '@sinnapi/ui/organisms';
import type { Theme } from '@sinnapi/ui/theme';
import MenuIcon from '@mui/icons-material/MenuRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { withAlpha } from '@sinnapi/ui/tokens';
import { PRIMARY_NAV, SITE } from '@/lib/config/site';
import { isActiveHref } from '@/lib/nav';
import { openSiteSearch } from '@/lib/searchEvents';
import NavTopBar from './atoms/NavTopBar';
import NavDrawer from './molecules/NavDrawer';

/** The dark logo on the light header, the light logo on the charcoal one. */
const LOGOS = [
  { src: '/logo.png', scheme: 'light' },
  { src: '/logo-light.png', scheme: 'dark' },
] as const;

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // One solid, sticky header on every page, the home page included: the home
  // hero is a light surface (since 2026-12-05), so the old see-through
  // over-the-photo state would put white nav text on a light background.

  // The active menu item reads as a distinct pill — a soft brand-tinted, fully
  // rounded background with bold brand-coloured text — so the current page stands
  // out clearly against the flat sibling links (Material 3 / pill-nav pattern),
  // instead of a subtle colour change that blends in.
  const activeNavSx = (theme: Theme) => ({
    fontWeight: 700,
    borderRadius: '999px',
    color: theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main,
    backgroundColor: withAlpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.22 : 0.1),
    '&:hover': {
      backgroundColor: withAlpha(
        theme.palette.primary.main,
        theme.palette.mode === 'dark' ? 0.3 : 0.16,
      ),
    },
  });

  // The "Become a Vendor" CTA doubles as a nav entry to `/apply`, so it lights up
  // like the primary-nav items when the vendor-application flow is open.
  const applyActive = isActiveHref(pathname, '/apply');

  // The shared theme sizes every Button as a standalone CTA: 20px text and
  // `paddingInline: 20`. Ten of them in one row is ~440px of padding alone,
  // which is why the desktop header could not fit inside a `maxWidth="lg"`
  // Container (1152px of content) at any viewport width — the row simply
  // ran past the right edge and took the page's scroll width with it.
  //
  // The header keeps the brand type scale and tightens only its own padding.
  // `flexShrink: 0` + `nowrap` stay: a nav label that wraps mid-word or
  // ellipses is worse than one that is a little tighter.
  const navItemSx = { flexShrink: 0, whiteSpace: 'nowrap', px: 1.25 } as const;

  return (
    <AppBar
      position="sticky"
      elevation={0}
      // `color="transparent"` makes the `sx` background authoritative: in CSS-variables
      // mode the default AppBar paints its own `var(--AppBar-background)` (plus a dark-mode
      // Paper overlay), which would otherwise override the solid surface we set below.
      color="transparent"
      sx={{
        backdropFilter: 'blur(8px)',
        backgroundColor: 'background.default',
        backgroundImage: 'none',
        color: 'text.primary',
        borderBottom: 1,
        borderColor: 'divider',
        // Dark mode pairs a deeper charcoal NavTopBar with a lighter "light black" nav
        // row (elevated paper surface) for a two-tier header. Light mode keeps the
        // standard off-white surface above. Selector resolves CSS vars at paint time.
        '[data-mui-color-scheme="dark"] &': { backgroundColor: 'background.paper' },
      }}
    >
      {/* Utility bar — discovery search (left) + contact & socials (right),
          a brand-teal strip above the main nav row. */}
      <NavTopBar />

      <Container>
        <Toolbar disableGutters sx={{ gap: 1.5, minWidth: 0 }}>
          <Box
            component={NextLink}
            href="/"
            aria-label={SITE.name}
            sx={{ display: 'inline-flex', alignItems: 'center', mr: 2 }}
          >
            {/* Both logos are rendered and CSS picks one by colour scheme. Choosing
                the src from `useColorScheme()` broke on hydration: the server
                renders the light-scheme logo, the client already knows the
                stored mode, and React keeps the server's `src` — so dark mode
                showed the teal logo on charcoal. */}
            {LOGOS.map(({ src, scheme }) => (
              <Box
                key={src}
                component="span"
                sx={{
                  display: scheme === 'light' ? 'inline-flex' : 'none',
                  '[data-mui-color-scheme="dark"] &': {
                    display: scheme === 'dark' ? 'inline-flex' : 'none',
                  },
                }}
              >
                <Image
                  src={src}
                  alt={SITE.name}
                  width={626}
                  height={399}
                  priority
                  style={{ height: 'clamp(32px, 9vw, 40px)', width: 'auto' }}
                />
              </Box>
            ))}
          </Box>

          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: 'none', lg: 'flex' }, flex: 1, minWidth: 0 }}
          >
            {PRIMARY_NAV.map((item) => {
              const active = isActiveHref(pathname, item.href);
              return (
                <Button
                  key={item.href}
                  component={NextLink}
                  href={item.href}
                  color="inherit"
                  aria-current={active ? 'page' : undefined}
                  sx={[navItemSx, active && activeNavSx]}
                >
                  {item.label}
                </Button>
              );
            })}
          </Stack>

          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center' }}
          >
            <Button
              component={NextLink}
              href="/apply"
              color="inherit"
              aria-current={applyActive ? 'page' : undefined}
              sx={[navItemSx, applyActive && activeNavSx]}
            >
              Become a Vendor
            </Button>
            <ThemeToggle />
            <Button
              component={NextLink}
              href="/sign-in"
              variant="outlined"
              color="primary"
              sx={navItemSx}
            >
              Sign in
            </Button>
            <PrimaryButton component={NextLink} href="/sign-up" sx={navItemSx}>
              Get started
            </PrimaryButton>
          </Stack>

          <Box sx={{ flex: 1, display: { lg: 'none' } }} />
          {/* Phones: the search strip above is hidden, so search lives here. */}
          <IconButton
            color="inherit"
            aria-label="Search vendors and events"
            onClick={openSiteSearch}
            sx={{ display: { xs: 'inline-flex', md: 'none' } }}
          >
            <SearchRounded />
          </IconButton>
          <ThemeToggle sx={{ display: { lg: 'none' } }} />
          <IconButton
            color="inherit"
            sx={{ display: { lg: 'none' } }}
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>

      <NavDrawer open={open} onClose={() => setOpen(false)} pathname={pathname ?? '/'} />
    </AppBar>
  );
}
