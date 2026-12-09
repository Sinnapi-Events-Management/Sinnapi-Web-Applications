import { charcoal, palette } from '@sinnapi/ui/tokens';

/** Hero ink and accents, shared by the hero and its molecules. */
export const TEAL_INK = palette.light.primary.dark;
export const TEAL = palette.light.primary.main;
/** Gold that holds ≥3:1 on the light canvas, for icons (the bright gold washes out). */
export const GOLD_INK = palette.light.secondary.dark;
/** Dark-scheme gold: muted, so it reads as an accent rather than yellow. */
export const DARK_GOLD = charcoal.secondary.main;
export const DARK = '[data-mui-color-scheme="dark"] &';

/** Easing used by every hero entrance: fast start, long soft landing. */
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';

/**
 * One-shot entrance for a hero element: a short fade-and-rise that starts
 * `delayMs` after first paint. It is a CSS keyframe, not a scroll reveal: the
 * hero is above the fold, so it plays on first render with no JS and needs no
 * hydration. Reduced-motion visitors get no animation, and no delay either:
 * the global rule shortens durations but would still hold each element
 * invisible for its delay.
 */
export function enter(delayMs: number) {
  return {
    animation: `sinnapi-hero-in .7s ${EASE_OUT} ${delayMs}ms both`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  } as const;
}

/**
 * Entrance for the likely LCP elements (headline, mosaic). It only moves them:
 * an opacity fade would hold back Largest Contentful Paint until the fade ends.
 */
export function rise(delayMs = 0) {
  return {
    animation: `sinnapi-hero-rise .9s ${EASE_OUT} ${delayMs}ms both`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  } as const;
}
