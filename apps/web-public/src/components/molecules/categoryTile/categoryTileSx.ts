import type { SxProps } from '@sinnapi/ui/system';
import type { Theme } from '@sinnapi/ui/theme';

const DARK = '[data-mui-color-scheme="dark"] &';

/**
 * Shared look for the rounded category tiles on paper surfaces — the
 * `/vendors` filter rail (buttons) and the category landing rail (links).
 * Selected = teal fill (teal is reserved for wayfinding) with a light-gold
 * icon. The icon wrapper must carry `className="tile-icon"`.
 */
export function categoryTileSx(active: boolean, disabled = false): SxProps<Theme> {
  return {
    flex: '0 0 auto',
    width: { xs: 88, md: 104 },
    minHeight: { xs: 104, md: 120 },
    px: 0.75,
    pt: 1.5,
    pb: 1.25,
    gap: 0.75,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    borderRadius: '20px',
    scrollSnapAlign: 'center',
    textDecoration: 'none',
    opacity: disabled ? 0.4 : 1,
    border: '1px solid',
    borderColor: active ? 'primary.main' : 'divider',
    bgcolor: active ? 'primary.main' : 'background.paper',
    color: active ? 'primary.contrastText' : 'text.primary',
    transition:
      'transform .3s cubic-bezier(.16,1,.3,1), background-color .2s ease, border-color .2s ease, box-shadow .3s ease, opacity .2s ease',
    '& .tile-icon': {
      display: 'grid',
      placeItems: 'center',
      height: 40,
      color: active ? 'secondary.light' : 'secondary.dark',
      transition: 'transform .4s cubic-bezier(.16,1,.3,1)',
    },
    '& .tile-label': {
      lineHeight: 1.2,
      fontSize: { xs: 13, md: 14 },
      fontWeight: active ? 700 : 600,
      textAlign: 'center',
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
      // Hyphenate at real syllables ("Entertain-ment"), using the page's
      // lang="en". `anywhere` split long words at any letter, so a narrow
      // tile showed "Entertainmen / t Provider". `break-word` is kept only as
      // a last resort for a word the dictionary can't split.
      hyphens: 'auto',
      WebkitHyphens: 'auto',
      overflowWrap: 'break-word',
    },
    '&:hover': {
      transform: 'translateY(-3px)',
      borderColor: active ? 'primary.main' : 'secondary.main',
      boxShadow: '0 10px 24px rgba(7,80,77,0.12)',
    },
    '&:hover .tile-icon': { transform: 'scale(1.08) rotate(-3deg)' },
    '&.Mui-focusVisible, &:focus-visible': {
      outline: '2px solid',
      outlineColor: 'primary.main',
      outlineOffset: 2,
    },
    [DARK]: {
      // Selected = a teal tint with a light label. Not `primary.contrastText`:
      // in dark mode that is dark ink (made for the bright teal fill), and on
      // this tint it all but vanished.
      bgcolor: active ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.22)' : 'background.paper',
      borderColor: active ? 'primary.main' : 'divider',
      color: 'text.primary',
      '& .tile-icon': { color: 'secondary.main' },
      '&:hover': {
        boxShadow: 'none',
        borderColor: active ? 'primary.light' : 'secondary.main',
      },
    },
  };
}

/** Horizontal, swipeable rail that hosts the tiles. */
export const tileRailSx = {
  display: 'flex',
  gap: { xs: 1, md: 1.5 },
  py: 1,
  overflowX: 'auto',
  scrollSnapType: 'x proximity',
  overscrollBehaviorX: 'contain',
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
} as const;
