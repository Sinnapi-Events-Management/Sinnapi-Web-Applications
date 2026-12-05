import type { Theme } from '@sinnapi/ui/theme';
import type { SxProps } from '@sinnapi/ui/system';
import { charcoalSurface, palette, sectionSurface, withAlpha } from '@sinnapi/ui/tokens';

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
 * Readable label for a gold-filled chip (`color="secondary"`). The shared theme
 * labels gold with white, which is only 2.6:1 on #c8973a in light mode; deep
 * teal is 4.9:1 (AA). Dark mode's gold already carries a dark label, so the
 * override is light-only. The portals keep the theme default; this is a
 * web-public decision.
 */
export const goldFillLabel = {
  color: palette.light.primary.dark,
  '[data-mui-color-scheme="dark"] &': { color: 'secondary.contrastText' },
} satisfies SxProps<Theme>;

/**
 * `goldFillLabel` for a contained gold button. MUI darkens the fill on hover,
 * and teal on the darker gold drops below AA, so hover keeps the gold and adds
 * a soft glow instead.
 */
export const goldFillButton = {
  ...goldFillLabel,
  '&:hover': {
    bgcolor: 'secondary.main',
    boxShadow: `0 8px 22px ${withAlpha(palette.light.secondary.dark, 0.35)}`,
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
