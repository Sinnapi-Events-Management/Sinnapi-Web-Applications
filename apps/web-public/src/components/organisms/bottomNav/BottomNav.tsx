'use client';
import { useEffect, useRef, useState } from 'react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, ButtonBase, Typography } from '@sinnapi/ui/atoms';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import HomeRounded from '@mui/icons-material/HomeRounded';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import StorefrontRounded from '@mui/icons-material/StorefrontRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import LocalOfferRounded from '@mui/icons-material/LocalOfferRounded';
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import AccountCircleRounded from '@mui/icons-material/AccountCircleRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import { isActiveHref } from '@/lib/nav';
import { openSiteSearch } from '@/lib/searchEvents';
import { STICKY_CTA_OPEN } from '@/lib/stickyCta';

/** Bar height without the safe area — keep in step with globals.css. */
const BAR_HEIGHT = 64;
/** Scroll distance before hide/show reacts, so jitter doesn't flicker it. */
const SCROLL_SLOP = 8;

type Tab = {
  label: string;
  href?: string;
  icon: SvgIconComponent;
  activeIcon: SvgIconComponent;
  /** Also active on these path prefixes. */
  also?: string[];
};

const TABS: Tab[] = [
  { label: 'Home', href: '/', icon: HomeOutlined, activeIcon: HomeRounded },
  { label: 'Vendors', href: '/vendors', icon: StorefrontOutlined, activeIcon: StorefrontRounded },
  { label: 'Search', icon: SearchRounded, activeIcon: SearchRounded },
  { label: 'Offers', href: '/offers', icon: LocalOfferOutlined, activeIcon: LocalOfferRounded },
  {
    label: 'Account',
    href: '/sign-in',
    icon: AccountCircleOutlined,
    activeIcon: AccountCircleRounded,
    also: ['/sign-up'],
  },
];

/** Pages that are a task in themselves; the bar would only get in the way. */
const HIDDEN_ON = ['/apply/register'];

function isTabActive(pathname: string, tab: Tab): boolean {
  if (!tab.href) return false;
  if (tab.href === '/') return pathname === '/';
  return isActiveHref(pathname, tab.href) || (tab.also ?? []).some((p) => pathname.startsWith(p));
}

/**
 * App-style bottom navigation for phones (below `md`): the four destinations
 * a visitor uses most plus Search in the thumb zone. Slides away while
 * scrolling down (more room to read) and returns on any scroll up.
 *
 * Publishes its footprint as `--floating-bottom` on <body>, which the toast
 * and WhatsApp button add to their `bottom`, so floating UI never sits on it.
 * Hidden while a page's own sticky action bar is up (they share the zone).
 */
export default function BottomNav() {
  const pathname = usePathname() ?? '/';
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  const off = HIDDEN_ON.some((p) => pathname.startsWith(p));

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY.current;
      if (Math.abs(dy) < SCROLL_SLOP) return;
      setHidden(dy > 0 && y > 120);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Show again on every navigation.
  useEffect(() => setHidden(false), [pathname]);

  // Tell floating UI how much room the bar takes right now (phones only).
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899.95px)');
    const apply = () => {
      const visible = mq.matches && !off && !hidden;
      document.body.style.setProperty(
        '--floating-bottom',
        visible ? `calc(${BAR_HEIGHT}px + env(safe-area-inset-bottom, 0px))` : '0px',
      );
    };
    apply();
    mq.addEventListener('change', apply);
    return () => {
      mq.removeEventListener('change', apply);
      document.body.style.removeProperty('--floating-bottom');
    };
  }, [hidden, off]);

  if (off) return null;

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        display: { xs: 'flex', md: 'none' },
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (t) => t.zIndex.appBar,
        height: `calc(${BAR_HEIGHT}px + env(safe-area-inset-bottom, 0px))`,
        pb: 'env(safe-area-inset-bottom, 0px)',
        bgcolor: 'background.paper',
        borderTop: 1,
        borderColor: 'divider',
        boxShadow: '0 -8px 24px rgba(20,16,24,0.06)',
        transform: hidden ? 'translateY(100%)' : 'none',
        transition: 'transform .3s cubic-bezier(.16,1,.3,1)',
        [STICKY_CTA_OPEN]: { display: 'none' },
      }}
    >
      {TABS.map((tab) => {
        const active = isTabActive(pathname, tab);
        const Icon = active ? tab.activeIcon : tab.icon;
        const content = (
          <>
            <Box
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 56,
                height: 30,
                borderRadius: 999,
                bgcolor: active
                  ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.12)'
                  : 'transparent',
                color: active ? 'primary.main' : 'text.secondary',
                transition: 'background-color .2s ease',
                '[data-mui-color-scheme="dark"] &': {
                  color: active ? 'primary.light' : 'text.secondary',
                },
              }}
            >
              <Icon sx={{ fontSize: 24 }} />
            </Box>
            <Typography
              component="span"
              sx={{
                fontSize: 12,
                lineHeight: 1,
                mt: 0.5,
                fontWeight: active ? 700 : 500,
                color: active ? 'text.primary' : 'text.secondary',
              }}
            >
              {tab.label}
            </Typography>
          </>
        );
        const sx = {
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'center',
          minHeight: BAR_HEIGHT,
          WebkitTapHighlightColor: 'transparent',
          '&:active > div': { transform: 'scale(0.94)' },
        } as const;

        return tab.href ? (
          <ButtonBase
            key={tab.label}
            component={NextLink}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            sx={sx}
          >
            {content}
          </ButtonBase>
        ) : (
          <ButtonBase
            key={tab.label}
            onClick={openSiteSearch}
            aria-label="Search vendors and events"
            sx={sx}
          >
            {content}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
