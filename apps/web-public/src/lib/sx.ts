import type { Theme } from '@sinnapi/ui/theme';
import type { SxProps } from '@sinnapi/ui/system';
import {
  charcoalSurface,
  common,
  gradientStops,
  palette,
  sectionSurface,
  withAlpha,
} from '@sinnapi/ui/tokens';

/**
 * Subtle alternating section surface. Light grey in light mode; in dark mode it
 * switches to the elevated paper surface so sections actually go dark instead of
 * staying on MUI's fixed `grey.50`.
 *
 * Implemented as a plain `sx` object (not a `theme => …` callback) on purpose:
 * most section wrappers are server components, and a function `sx` can't cross
 * the RSC boundary into the client `Box`. The `data-mui-color-scheme` selector
 * is set on `<html>` by `ColorModeProvider`, so the CSS variables resolve at
 * paint time with no flash. Spread it into a section wrapper's `sx`.
 */
export const mutedSurface = {
  bgcolor: 'grey.50',
  '[data-mui-color-scheme="dark"] &': { bgcolor: 'background.paper' },
} satisfies SxProps<Theme>;

/**
 * Warm "soft" section surface: ivory with a faint gold cast, one step of
 * emphasis between the page canvas and the strong teal brand band. Use it for a
 * light section that sits next to the canvas (where `mutedSurface`'s cool grey
 * would barely register). Dark mode steps up to the raised charcoal level so the
 * band still separates from the canvas-dark sections around it.
 */
export const warmSurface = {
  bgcolor: sectionSurface.soft,
  '[data-mui-color-scheme="dark"] &': { bgcolor: charcoalSurface.raised },
} satisfies SxProps<Theme>;

/**
 * Light-mode fill for any gold surface that carries text or an icon. Product
 * decision (2026-12-05): white text on gold. White on the brand gold #c8973a
 * is only 2.6:1, so the fill is the deeper brand gold (`gradientStops.goldDark`),
 * where white is 4.7:1 (AA). Purely decorative gold (rules, edges, separators)
 * keeps `secondary.main`.
 */
export const GOLD_FILL = gradientStops.goldDark;

/**
 * Gold fill with a readable label: deep gold + white in light mode. Dark mode
 * keeps the bright dark-scheme gold with its dark label (white on #F6D064 would
 * be 1.5:1). Sets the fill as well as the label, so spread it after any
 * `bgcolor` of your own. The portals keep the theme default; this is a
 * web-public decision.
 */
export const goldFillLabel = {
  bgcolor: GOLD_FILL,
  borderColor: GOLD_FILL,
  color: common.white,
  '[data-mui-color-scheme="dark"] &': {
    bgcolor: 'secondary.main',
    borderColor: 'secondary.main',
    color: 'secondary.contrastText',
  },
} satisfies SxProps<Theme>;

/**
 * `goldFillLabel` for a contained gold button. MUI darkens the fill on hover,
 * which would drift off the brand gold, so hover keeps the fill and adds a
 * soft glow instead.
 */
export const goldFillButton = {
  ...goldFillLabel,
  '&:hover': {
    bgcolor: GOLD_FILL,
    boxShadow: `0 8px 22px ${withAlpha(GOLD_FILL, 0.35)}`,
  },
  '[data-mui-color-scheme="dark"] &': {
    ...goldFillLabel['[data-mui-color-scheme="dark"] &'],
    '&:hover': { bgcolor: 'secondary.main' },
  },
} satisfies SxProps<Theme>;

/**
 * Scroll offset for in-page anchor targets (e.g. `/about#story`). The public
 * navbar is `sticky` on inner pages — utility top bar + toolbar — so a raw hash
 * jump would land the section underneath it. Spread this into the anchored
 * element's `sx` so the browser leaves room for the sticky header on scroll.
 */
export const scrollAnchor = {
  scrollMarginTop: { xs: 112, md: 132 },
} satisfies SxProps<Theme>;
