import NextLink from 'next/link';
import { Box, Container, Stack, Typography } from '@sinnapi/ui/atoms';
import Verified from '@mui/icons-material/Verified';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { SITE } from '@/lib/config/site';
import type { CategoryOption, FilterOption } from '@/lib/types';
import HeroSearch from './molecules/HeroSearch';
import HeroMosaic from './molecules/HeroMosaic';
import HeroPhotoStrip from './molecules/HeroPhotoStrip';
import HeroAmbient from './atoms/HeroAmbient';
import { TRUST_SIGNALS } from './data/heroContent';
import { DARK, DARK_GOLD, GOLD_INK, TEAL, TEAL_INK, enter, rise } from '@/lib/heroStyle';

type HeroSectionProps = {
  /** Ranked categories — the first few become one-tap shortcuts. */
  categories: CategoryOption[];
  regions: FilterOption[];
};

const SHORTCUTS = 5;

/**
 * Home hero. Search-first: the headline, then a What · Where card, then
 * one-tap category shortcuts — on a phone the search lands inside the first
 * screen instead of two screens down. A quiet line routes vendors to /apply
 * without competing with the client path.
 *
 * A light surface (since 2026-12-05) with an animated photo mosaic on large
 * screens and a drifting photo strip on phones; soft drifting glows and a
 * faint grain give the canvas depth. Motion is subtle and CSS-only: one
 * staggered entrance on load (under a second), then slow ambient drift. The
 * headline and mosaic only move on entrance (never fade), so LCP isn't
 * delayed; reduced-motion visitors get a still page. Dark mode is the neutral
 * charcoal canvas, keeping the charcoal scheme's no-hue-tilt rule.
 */
export default function HeroSection({ categories, regions }: HeroSectionProps) {
  const shortcuts = categories.slice(0, SHORTCUTS);

  return (
    <Box
      component="section"
      aria-label="Find vendors for your event"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        color: TEAL_INK,
        bgcolor: 'background.default',
        pt: { xs: 4, md: 7 },
        pb: { xs: 5, md: 8 },
        [DARK]: { color: 'text.primary' },
      }}
    >
      <HeroAmbient />
      <Container sx={{ position: 'relative' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
            gap: { xs: 6, lg: 8 },
            alignItems: 'center',
          }}
        >
          <Box>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{
                display: 'inline-flex',
                mb: { xs: 2, md: 3 },
                px: 1.5,
                py: 0.5,
                borderRadius: 999,
                bgcolor: common.white,
                border: `1px solid ${withAlpha(TEAL, 0.16)}`,
                boxShadow: `0 4px 14px ${withAlpha(TEAL, 0.06)}`,
                [DARK]: { bgcolor: 'background.paper', borderColor: 'divider', boxShadow: 'none' },
                ...enter(0),
              }}
            >
              <Verified sx={{ fontSize: 18, color: GOLD_INK, [DARK]: { color: DARK_GOLD } }} />
              <Typography sx={{ fontSize: 15, fontWeight: 600, letterSpacing: '0.02em' }}>
                Every vendor, vetted. Every event, effortless
              </Typography>
            </Stack>

            <Typography
              variant="h1"
              sx={{
                color: 'inherit',
                fontSize: { xs: '2.35rem', sm: '3.1rem', md: '4rem' },
                lineHeight: 1.02,
                letterSpacing: '-0.01em',
                maxWidth: 720,
                ...rise(60),
              }}
            >
              {SITE.tagline}
            </Typography>
            <Typography
              sx={{
                mt: { xs: 1.5, md: 2.5 },
                fontSize: { xs: 19, md: 23 },
                lineHeight: 1.45,
                color: palette.light.text.secondary,
                maxWidth: 600,
                [DARK]: { color: 'text.secondary' },
                ...enter(160),
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {SITE.description}
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                Compare verified vendors across Uganda and book with escrow-protected payments.
              </Box>
            </Typography>

            <Box sx={{ mt: { xs: 3, md: 4.5 }, ...enter(260) }}>
              <HeroSearch categories={categories} regions={regions} />
            </Box>

            {shortcuts.length > 0 && (
              <Box sx={{ mt: { xs: 2.5, md: 3 } }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    color: TEAL,
                    mb: 1.25,
                    [DARK]: { color: 'text.secondary' },
                    ...enter(360),
                  }}
                >
                  Popular right now
                </Typography>
                <Box
                  component="ul"
                  sx={{
                    listStyle: 'none',
                    m: 0,
                    p: 0,
                    display: 'flex',
                    gap: 1,
                    overflowX: { xs: 'auto', md: 'visible' },
                    flexWrap: { xs: 'nowrap', md: 'wrap' },
                    mx: { xs: -2, sm: 0 },
                    px: { xs: 2, sm: 0 },
                    scrollbarWidth: 'none',
                    '&::-webkit-scrollbar': { display: 'none' },
                  }}
                >
                  {shortcuts.map((c, i) => (
                    <Box component="li" key={c.key} sx={enter(400 + i * 60)}>
                      <Box
                        component={NextLink}
                        href={`/vendors?category=${encodeURIComponent(c.key)}`}
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 1,
                          whiteSpace: 'nowrap',
                          minHeight: 44,
                          pl: 1,
                          pr: 2,
                          borderRadius: 999,
                          textDecoration: 'none',
                          color: TEAL_INK,
                          fontSize: 16,
                          fontWeight: 600,
                          border: `1px solid ${withAlpha(TEAL, 0.18)}`,
                          bgcolor: common.white,
                          transition:
                            'background-color .2s ease, border-color .2s ease, box-shadow .2s ease, transform .2s ease',
                          '& .chip-icon': { color: GOLD_INK },
                          '&:hover': {
                            borderColor: GOLD_INK,
                            boxShadow: `0 6px 16px ${withAlpha(TEAL, 0.1)}`,
                            transform: 'translateY(-2px)',
                          },
                          '&:hover .chip-icon': { transform: 'rotate(-6deg) scale(1.08)' },
                          '& .chip-icon svg, & .chip-icon': { transition: 'transform .3s ease' },
                          '&:focus-visible': { outline: `2px solid ${TEAL}`, outlineOffset: 2 },
                          [DARK]: {
                            color: 'text.primary',
                            bgcolor: 'background.paper',
                            borderColor: 'divider',
                            '& .chip-icon': { color: DARK_GOLD },
                            '&:hover': { borderColor: DARK_GOLD, boxShadow: 'none' },
                            '&:focus-visible': { outlineColor: DARK_GOLD },
                          },
                        }}
                      >
                        <Box
                          className="chip-icon"
                          sx={{ display: 'grid', placeItems: 'center', width: 30, height: 30 }}
                        >
                          <CategoryIcon categoryKey={c.key} size={26} />
                        </Box>
                        {c.name}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={{ xs: 1.5, sm: 3 }}
              alignItems={{ sm: 'center' }}
              sx={{
                mt: { xs: 3, md: 4 },
                color: palette.light.text.secondary,
                [DARK]: { color: 'text.secondary' },
                ...enter(700),
              }}
            >
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={2}>
                {TRUST_SIGNALS.map((t) => (
                  <Stack key={t} direction="row" spacing={0.75} alignItems="center">
                    <Verified
                      sx={{ fontSize: 18, color: GOLD_INK, [DARK]: { color: DARK_GOLD } }}
                    />
                    <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{t}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>

            <HeroPhotoStrip />

            <Box
              component={NextLink}
              href="/apply"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                mt: { xs: 2.5, md: 3 },
                // Teal text with a gold underline: gold text on the light
                // canvas falls below AA.
                color: TEAL,
                fontSize: 17,
                fontWeight: 600,
                textDecoration: 'none',
                borderBottom: `1px solid ${withAlpha(GOLD_INK, 0.6)}`,
                '& svg': { transition: 'transform .25s ease' },
                '&:hover svg': { transform: 'translateX(4px)' },
                [DARK]: { color: DARK_GOLD, borderBottomColor: withAlpha(DARK_GOLD, 0.45) },
                ...enter(780),
              }}
            >
              Are you a vendor? List your business on Sinnapi
              <ArrowForwardRounded sx={{ fontSize: 18 }} />
            </Box>
          </Box>

          <HeroMosaic />
        </Box>
      </Container>
    </Box>
  );
}
