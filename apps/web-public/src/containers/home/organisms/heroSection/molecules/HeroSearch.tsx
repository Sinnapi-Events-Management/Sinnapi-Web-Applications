import { Box, Typography } from '@sinnapi/ui/atoms';
import SearchRounded from '@mui/icons-material/SearchRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import { GOLD_FILL } from '@/lib/sx';
import type { CategoryOption, FilterOption } from '@/lib/types';

type HeroSearchProps = {
  categories: CategoryOption[];
  regions: FilterOption[];
};

const fieldSx = {
  position: 'relative',
  flex: 1,
  minWidth: 0,
  px: { xs: 2, md: 3 },
  py: { xs: 1.25, md: 1.5 },
  borderRadius: { xs: '14px', md: '999px' },
  transition: 'background-color .2s ease',
  '&:hover, &:focus-within': { bgcolor: withAlpha(palette.light.primary.main, 0.06) },
  '& select': {
    appearance: 'none',
    WebkitAppearance: 'none',
    width: '100%',
    border: 0,
    outline: 0,
    bgcolor: 'transparent',
    p: 0,
    pr: 3,
    font: 'inherit',
    fontSize: { xs: 18, md: 19 },
    // The card is always light (in both schemes), so its ink is pinned to
    // the light palette rather than following the colour scheme.
    color: palette.light.text.primary,
    cursor: 'pointer',
    textOverflow: 'ellipsis',
  },
  '& .field-chevron': {
    position: 'absolute',
    right: { xs: 12, md: 20 },
    bottom: { xs: 12, md: 14 },
    pointerEvents: 'none',
    color: palette.light.text.secondary,
  },
} as const;

const labelSx = {
  display: 'block',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: palette.light.primary.main,
  mb: 0.25,
} as const;

/**
 * "What · Where · Search" card. A plain GET form onto `/vendors`, whose URL
 * parser already validates `category` and `region` and drops empty values, so
 * it works before hydration and without JS, and phones get their native
 * picker for each select. Always rendered as a white card, in both colour
 * schemes: on the light hero it lifts with a soft teal-tinted shadow and a
 * hairline; on the charcoal hero it is the one bright surface, so the search
 * stays the first thing the eye lands on.
 */
export default function HeroSearch({ categories, regions }: HeroSearchProps) {
  return (
    <Box
      component="form"
      action="/vendors"
      method="get"
      role="search"
      aria-label="Find event vendors"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { md: 'center' },
        gap: { xs: 0.5, md: 0 },
        p: { xs: 1, md: 1 },
        borderRadius: { xs: '22px', md: '999px' },
        bgcolor: common.white,
        color: palette.light.text.primary,
        border: `1px solid ${withAlpha(palette.light.primary.main, 0.12)}`,
        boxShadow: `0 20px 50px ${withAlpha(palette.light.primary.dark, 0.12)}, 0 2px 6px ${withAlpha(palette.light.primary.dark, 0.06)}`,
        '[data-mui-color-scheme="dark"] &': {
          borderColor: 'transparent',
          boxShadow: `0 24px 60px ${withAlpha(common.black, 0.5)}`,
        },
        colorScheme: 'light',
        maxWidth: 720,
      }}
    >
      <Box component="label" sx={fieldSx}>
        <Typography component="span" sx={labelSx}>
          What do you need?
        </Typography>
        <select name="category" defaultValue="">
          <option value="">All services</option>
          {categories.map((c) => (
            <option key={c.key} value={c.key}>
              {c.name}
            </option>
          ))}
        </select>
        <ExpandMoreRounded className="field-chevron" fontSize="small" />
      </Box>

      <Box
        aria-hidden
        sx={{
          display: { xs: 'none', md: 'block' },
          width: '1px',
          alignSelf: 'stretch',
          my: 1.5,
          bgcolor: withAlpha(palette.light.text.primary, 0.12),
        }}
      />
      <Box
        aria-hidden
        sx={{
          display: { xs: 'block', md: 'none' },
          height: '1px',
          mx: 2,
          bgcolor: withAlpha(palette.light.text.primary, 0.1),
        }}
      />

      <Box component="label" sx={fieldSx}>
        <Typography component="span" sx={labelSx}>
          Where?
        </Typography>
        <select name="region" defaultValue="">
          <option value="">All of Uganda</option>
          {regions.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <ExpandMoreRounded className="field-chevron" fontSize="small" />
      </Box>

      <Box
        component="button"
        type="submit"
        sx={{
          flexShrink: 0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          minHeight: 56,
          px: { xs: 3, md: 3.5 },
          mt: { xs: 0.5, md: 0 },
          border: 0,
          borderRadius: { xs: '16px', md: '999px' },
          cursor: 'pointer',
          font: 'inherit',
          fontSize: 19,
          fontWeight: 600,
          // White on the deep gold fill (4.7:1, AA) — see GOLD_FILL. Dark
          // mode keeps the earlier brand gold with a deep-teal label (4.9:1).
          // Hover keeps the fill and adds a soft glow.
          color: common.white,
          bgcolor: GOLD_FILL,
          transition: 'box-shadow .2s ease, transform .2s ease',
          '&:hover': {
            boxShadow: `0 8px 22px ${withAlpha(GOLD_FILL, 0.35)}`,
          },
          '[data-mui-color-scheme="dark"] &': {
            color: palette.light.primary.dark,
            bgcolor: palette.light.secondary.main,
          },
          '&:active': { transform: 'scale(0.98)' },
          '&:focus-visible': {
            outline: `3px solid ${palette.light.primary.main}`,
            outlineOffset: 2,
          },
        }}
      >
        <SearchRounded />
        Find vendors
      </Box>
    </Box>
  );
}
