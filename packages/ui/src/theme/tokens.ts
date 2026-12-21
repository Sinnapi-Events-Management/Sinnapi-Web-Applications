/**
 * Sinnapi design tokens — single source of truth for color, radius, spacing.
 * Pure data (no React / no MUI), so this file is safe to import anywhere,
 * including build scripts and non-React contexts.
 */

export const palette = {
  light: {
    mode: 'light',
    // `lightest`/`lighter` are pale tints above `light`, for subtle surfaces/backgrounds.
    primary: {
      lightest: '#E2F0F1',
      lighter: '#8CC3C8',
      light: '#3F9BA3',
      main: '#07504D',
      dark: '#053837',
      contrastText: '#FFFFFF',
    },
    // White on main (#c8973a) is only 2.6:1, below WCAG AA for button text.
    // Gold-filled buttons on the public site label it in primary.dark instead
    // (4.9:1); `contrastText` stays white for the MUI defaults the portals use.
    secondary: {
      lightest: '#FDFCF5D6',
      lighter: '#FAE3A2',
      light: '#F6D064',
      main: '#c8973a',
      dark: '#a2770a',
      contrastText: '#FFFFFF',
    },
    success: {
      lightest: '#E7F4E8',
      lighter: '#9FD4A4',
      light: '#5FB868',
      main: '#2E7D32',
      dark: '#1B5E20',
      contrastText: '#FFFFFF',
    },
    warning: {
      lightest: '#FFF4E3',
      lighter: '#FFD391',
      light: '#FFB547',
      main: '#ED6C02',
      dark: '#B53D00',
      // White, like every other solid status fill. The dark scheme keeps dark
      // ink: its warning is a pale amber that white would wash out.
      contrastText: '#FFFFFF',
    },
    error: {
      lightest: '#FDE5E5',
      lighter: '#F59896',
      light: '#EF5350',
      main: '#D32F2F',
      dark: '#9A1B1B',
      contrastText: '#FFFFFF',
    },
    info: {
      lightest: '#E5F6FE',
      lighter: '#95DBFA',
      light: '#4FC3F7',
      main: '#0288D1',
      dark: '#01579B',
      contrastText: '#FFFFFF',
    },
    background: { default: '#FAF9FB', paper: '#FFFFFF' },
    text: { primary: '#1A1320', secondary: '#5C5468', disabled: '#A8A0B5' },
    divider: 'rgba(26,19,32,0.12)',
  },
  // The dark scheme is a neutral charcoal with no hue tilt (changed 2026-11-24:
  // the earlier warm, gold-tilted canvas `#14100B` read as brown). Following
  // Material's dark-theme guidance: never pure black, elevation shown by
  // lighter surfaces rather than shadows, text off pure white, and the accents
  // lifted to lighter stops so they keep AA contrast on the dark canvas.
  dark: {
    mode: 'dark',
    primary: {
      lightest: '#ECF6F6',
      lighter: '#B2DCDA',
      light: '#7FC4C1',
      main: '#3F9BA3',
      dark: '#07504D',
      contrastText: '#141414',
    },
    secondary: {
      lightest: '#FEFAEF',
      lighter: '#FCECBE',
      light: '#FADF92',
      main: '#F6D064',
      dark: '#D4A017',
      contrastText: '#141414',
    },
    success: { lightest: '#E7F4E8', lighter: '#9FD4A4', main: '#5FB868' },
    warning: { lightest: '#FFF4E3', lighter: '#FFD391', main: '#FFB547' },
    error: { lightest: '#FDE5E5', lighter: '#F59896', main: '#EF5350' },
    info: { lightest: '#E5F6FE', lighter: '#95DBFA', main: '#4FC3F7' },
    background: { default: '#141414', paper: '#1E1E1E' },
    text: { primary: '#EDEDED', secondary: '#A3A3A3', disabled: '#5E5E5E' },
    divider: 'rgba(255,255,255,0.09)',
  },
} as const;

/**
 * The dark scheme every app ships (admin, client, vendor portals and the public
 * site): a neutral charcoal with no hue tilt, in the manner of modern
 * editor/tool dark modes (VS Code, Linear, Vercel).
 *
 * Elevation is carried by lightness steps rather than colour — canvas → paper →
 * raised — each about 4% apart, with hairline dividers at ~9% white. Gold is
 * muted (~#D9B35E rather than the bright #F6D064) so it reads as a brand accent
 * on the few places it is spent (primary buttons, the active step, money
 * figures) instead of as yellow. Status colours keep the dark scheme's lighter
 * stops, which already read well on a neutral canvas.
 */
export const charcoal = {
  ...palette.dark,
  primary: { ...palette.dark.primary, contrastText: '#141414' },
  secondary: {
    lightest: '#FAF3E2',
    lighter: '#F0DCAE',
    light: '#E6C987',
    main: '#D9B35E',
    dark: '#C49A45',
    contrastText: '#141414',
  },
  background: { default: '#141414', paper: '#1E1E1E' },
  text: { primary: '#EDEDED', secondary: '#A3A3A3', disabled: '#5E5E5E' },
  divider: 'rgba(255,255,255,0.09)',
  action: {
    hover: 'rgba(255,255,255,0.05)',
    selected: 'rgba(255,255,255,0.08)',
    focus: 'rgba(255,255,255,0.12)',
  },
} as const;

/** Surface steps of the charcoal scheme, for raised panels outside the palette. */
export const charcoalSurface = {
  canvas: '#141414',
  paper: '#1E1E1E',
  raised: '#232323',
  border: '#2B2B2B',
} as const;

/**
 * Absolute black & white. MUI exposes these as `theme.palette.common`, but the
 * palette only exists at runtime inside a React/theme context. This token gives
 * the same hexes to non-theme call sites (e.g. Server Components composing an
 * overlay with `alpha(common.white, 0.85)`) so white/black are token-sourced too.
 */
export const common = { white: '#FFFFFF', black: '#000000' } as const;

/**
 * Solid color stops for decorative marketing gradients/overlays (hero + CTAs).
 * They sit outside the semantic palette because they never recolor with the
 * scheme — components compose the final translucent layer with `alpha()` at the
 * call site rather than inlining `rgba()`. Kept here so the hex values still
 * have a single source of truth.
 */
export const gradientStops = {
  tealDeep: '#042E2C', // hero overlay start — one shade below primary.dark
  gold: '#B9890F', // vendor CTA gradient (brand gold before AA-deepening)
  goldDark: '#946D0B', // vendor CTA gradient
  neutralDeep: '#232323', // dark-mode photo overlay neutral
} as const;

/**
 * Light-scheme section backgrounds for marketing pages, ordered by emphasis:
 * the page canvas (`background.default`) → `soft` → `stone` → the one "strong" brand band
 * (teal hero). `soft` is a warm ivory with a faint gold cast, so a section on it
 * stays distinct from the cool `#FAF9FB` canvas beside it without adding
 * another dark band. Dark mode uses `charcoalSurface` steps instead.
 */
export const sectionSurface = {
  soft: '#F7F3EA',
  softBorder: '#E9E1CF', // hairline on/around the soft surface
  // Restrained neutral stone for a thin divider band (e.g. the text marquee
  // under the hero). Deliberately *not* another warm beige: a hue step away
  // from the ivory `soft` section beside it, so the two read as separate
  // without going darker or brighter. Deep teal ink 10.4:1, deep gold 3.8:1.
  stone: '#E7E7E4',
  stoneBorder: '#D3D3CE', // hairline edges of the stone band
} as const;

/**
 * Compose a translucent color from a solid hex token + opacity, returning an
 * `rgba()` string. Pure (no MUI/React), so Server Components can call it during
 * render with NO `'use client'` boundary — the SSR/SEO-safe equivalent of MUI's
 * `alpha()` for the hex tokens above. Accepts 3- or 6-digit hex.
 *
 * @example withAlpha(common.white, 0.85) // 'rgba(255, 255, 255, 0.85)'
 */
export function withAlpha(hex: string, opacity: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.replace(/./g, '$&$&') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const radius = { sm: 8, md: 12, pill: 999 } as const;

/**
 * Third-party brand colors that are mandated by an external service and are NOT
 * part of the theme palette (they never change with the color scheme). Kept here
 * so apps reference a token instead of inlining a brand hex.
 */
export const brand = {
  whatsapp: { main: '#25D366', dark: '#1EBE57' },
  // Payment-method marks at checkout. Card networks and wallets require their
  // marks in their own colours, so these sit on a white tile in both schemes
  // rather than being re-tinted for dark mode.
  mtn: { yellow: '#FFCB05', ink: '#000000' },
  airtel: { red: '#E40000' },
  visa: { blue: '#1434CB' },
  mastercard: { red: '#EB001B', yellow: '#F79E1B', orange: '#FF5F00' },
  paypal: { navy: '#002991', blue: '#008CFF', sky: '#60CDFF' },
} as const;

export const fonts = {
  body: '"Cormorant Garamond", Georgia, serif',
  heading: '"Cormorant Garamond", Georgia, serif',
} as const;

// The pale gold tonal pair (pill / initials) shared across kits.
export { GOLD_TONE, goldToneSx } from './goldTone';
