'use client';
import { experimental_extendTheme as extendTheme, type ThemeOptions } from '@mui/material/styles';
import { palette, charcoal, fonts, withAlpha } from './tokens';
import { modalOverrides, numeralOverrides } from './theme';

/**
 * The **portal** design language — shared by admin, client and vendor.
 *
 * Distinct from the `lightTheme`/`darkTheme` in `./theme`, which dress the
 * marketing site: the portals run denser typography and controls, and a
 * secondary-forward (gold) action colour. This module is the single source of
 * truth for all three; previously each app carried its own near-identical copy
 * and they had already begun to drift.
 *
 * ## The 60-30-10 balance
 *
 * Gold (`secondary`) is the portal's default action colour — every button reads
 * gold unless it opts into a semantic colour (error/success) or is explicitly
 * set otherwise. Teal (`primary`) is *reserved for wayfinding*: nav active
 * states, the logo wordmark, links and verification marks. Spending teal on
 * ordinary actions is what previously made the client and vendor portals read
 * as a different product from admin.
 */

/** Selector for the dark scheme emitted by the CSS-vars provider. */
const DARK = '[data-mui-color-scheme="dark"] &';

type ChipTone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
const CHIP_TONES: readonly ChipTone[] = [
  'primary',
  'secondary',
  'success',
  'warning',
  'error',
  'info',
];

/**
 * In charcoal dark mode a *filled* coloured chip renders tonal — a faint tint of
 * its colour, a hairline in the same hue, and the colour as ink — the way
 * GitHub/Linear/Vercel draw status pills. Solid saturated pills (bright blue,
 * green, gold) were the loudest thing on every dark list screen. Light mode is
 * untouched: solid fills read well on white. Teal ink uses `.light`, since its
 * `.main` sits under AA on the dark panel.
 */
function tonalChipInDark(ownerState: { color?: string; variant?: string }) {
  const tone = ownerState.color as ChipTone | undefined;
  if (ownerState.variant === 'outlined' || !tone || !CHIP_TONES.includes(tone)) return {};
  const main = charcoal[tone].main;
  const ink = tone === 'primary' ? charcoal.primary.light : main;
  return {
    [DARK]: {
      color: ink,
      backgroundColor: withAlpha(main, 0.14),
      border: `1px solid ${withAlpha(main, 0.3)}`,
      '& .MuiChip-icon, & .MuiChip-deleteIcon': { color: ink },
      '&.MuiChip-clickable:hover': { backgroundColor: withAlpha(main, 0.22) },
    },
  };
}

/** Palette-independent options: typography scale and component defaults. */
export const portalThemeBase: ThemeOptions = {
  shape: { borderRadius: 8 },
  breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 } },
  typography: {
    fontFamily: fonts.body,
    h1: { fontFamily: fonts.heading, fontWeight: 600, fontSize: '2.75rem', lineHeight: 1.15 },
    h2: { fontFamily: fonts.heading, fontWeight: 700, fontSize: '2.25rem', lineHeight: 1.2 },
    h3: { fontFamily: fonts.heading, fontWeight: 700, fontSize: '1.75rem', lineHeight: 1.25 },
    h4: { fontFamily: fonts.heading, fontWeight: 600, fontSize: '1.375rem' },
    h5: { fontFamily: fonts.heading, fontWeight: 600, fontSize: '1.25rem' },
    h6: { fontFamily: fonts.heading, fontWeight: 600, fontSize: '1.125rem' },
    // Cormorant Garamond has a notably smaller x-height than Inter (the
    // previous body font), so the MUI/Roboto-tuned default body scale reads
    // visibly smaller at the same nominal size. Body/UI variants are bumped
    // ~1 step up from MUI's defaults to compensate.
    body1: { fontSize: '1.25rem', lineHeight: 1.6 },
    body2: { fontSize: '1.125rem', lineHeight: 1.55 },
    subtitle1: { fontSize: '1.125rem', lineHeight: 1.5 },
    subtitle2: { fontSize: '1rem', lineHeight: 1.5, fontWeight: 500 },
    caption: { fontSize: '1rem', lineHeight: 1.4 },
    button: { fontSize: '1.25rem', fontWeight: 600, textTransform: 'none', letterSpacing: '0.3px' },
    overline: { fontSize: '1rem', fontWeight: 600, letterSpacing: '1px' },
  },
  components: {
    // Shared across all four apps: the 4px-blurred modal scrim.
    ...modalOverrides,
    ...numeralOverrides,
    // Gold (`secondary`) as the default action colour — see the balance note
    // above. Applies to contained, outlined and text alike;
    // `secondary.contrastText` keeps solid buttons AA-legible, and
    // outlined/text use `secondary.main`/`.dark`, which clear contrast on the
    // pale-gold light canvas and the charcoal dark canvas alike.
    MuiButton: {
      defaultProps: { disableElevation: true, color: 'secondary' },
      styleOverrides: {
        root: { borderRadius: 8, minHeight: 42 },
        // MUI hardcodes fontSize per `size` (13px small / 15px large) inside
        // Button itself, overriding typography.button for anything but the
        // default medium size — restate it here so every size stays 1.25rem.
        sizeSmall: { fontSize: '1.25rem' },
        sizeMedium: { fontSize: '1.25rem' },
        sizeLarge: { fontSize: '1.25rem' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { fontSize: '1.25rem' },
        sizeSmall: { fontSize: '1.25rem' },
        sizeMedium: { fontSize: '1.25rem' },
        sizeLarge: { fontSize: '1.25rem' },
      },
    },
    MuiCard: { styleOverrides: { root: { borderRadius: 12 } } },
    // Outlined surfaces (feed cards, sidebars, section cards): a hairline plus a
    // very soft 1px shadow, the Stripe / Linear way of lifting white cards off
    // a light grey canvas. Dark mode keeps hairlines only, since a shadow on
    // charcoal reads as a smudge.
    MuiPaper: {
      styleOverrides: {
        outlined: {
          boxShadow: '0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.03)',
          [DARK]: { boxShadow: 'none' },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: ({ ownerState }) => ({ borderRadius: 999, ...tonalChipInDark(ownerState) }),
      },
    },
    MuiTextField: { defaultProps: { variant: 'outlined', fullWidth: true, size: 'small' } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          // The selected nav row is a neutral raised highlight in charcoal dark
          // mode; the teal icon alone marks it as wayfinding. MUI's default
          // primary-tinted fill read as a blue-green smear on the neutral canvas.
          [DARK]: {
            '&.Mui-selected': { backgroundColor: charcoal.action.selected },
            '&.Mui-selected:hover': { backgroundColor: 'rgba(255,255,255,0.11)' },
          },
        },
      },
    },
  },
};

/**
 * Light scheme: a cool light-grey canvas (#F7F8FA) with white cards and a
 * cool hairline (#E6E8EC), the Stripe / Linear layering. Changed 2026-12-20:
 * the earlier canvas, the palest gold tint (`secondary.lightest`), read as a
 * dull beige behind white cards. Gold is now spent only on actions, active
 * tabs and tags (well under 10% of the screen), which makes it stand out more.
 */
export const portalLightPalette = {
  ...palette.light,
  background: {
    ...palette.light.background,
    default: '#F7F8FA',
  },
  divider: '#E6E8EC',
};

/**
 * Dark scheme: the neutral `charcoal` palette (see ./tokens), shared with the
 * public site. A hue-tilted canvas read as brown across dense screens, so every
 * app goes neutral and lets a muted gold carry the brand on the few places it
 * is spent.
 */
export const portalDarkPalette = charcoal;

/**
 * Builds the portal theme: a single CSS-variables theme carrying both schemes.
 * The active scheme is chosen at runtime by `ColorModeProvider`/`useColorScheme`
 * (via the AppBar's `ThemeToggle`) and applied through CSS variables, so
 * toggling re-colours the portal instantly and the choice persists across
 * reloads with no flash.
 */
export function createPortalTheme() {
  return extendTheme({
    ...portalThemeBase,
    colorSchemes: {
      light: { palette: portalLightPalette },
      dark: { palette: portalDarkPalette },
    },
  });
}
