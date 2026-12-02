import NextLink from 'next/link';
import Image from 'next/image';
import { Box, Container, Stack, Typography } from '@sinnapi/ui/atoms';
import Verified from '@mui/icons-material/Verified';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { common, gradientStops, palette, withAlpha } from '@sinnapi/ui/tokens';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { SITE } from '@/lib/config/site';
import { IMAGES } from '@/lib/assets';
import type { CategoryOption, FilterOption } from '@/lib/types';
import HeroSearch from './molecules/HeroSearch';
import { TRUST_SIGNALS } from './data/heroContent';

type HeroSectionProps = {
  /** Ranked categories — the first few become one-tap shortcuts. */
  categories: CategoryOption[];
  regions: FilterOption[];
};

const SHORTCUTS = 5;
const GOLD = palette.light.secondary.light;

/**
 * Home hero. Search-first: the headline, then a What · Where card, then
 * one-tap category shortcuts — on a phone the search lands inside the first
 * screen instead of two screens down. A quiet line routes vendors to /apply
 * without competing with the client path. Nothing here waits on a reveal
 * (above the fold); only the background drifts, and not under reduced motion.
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
        color: common.white,
        backgroundColor: 'primary.dark',
        // Clears the fixed, transparent navbar that overlays the hero.
        pt: { xs: 17, md: 18 },
        pb: { xs: 6, md: 12 },
      }}
    >
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            transform: 'scale(1.08)',
            '@keyframes heroKenBurns': {
              '0%': { transform: 'scale(1.08) translate3d(0, 0, 0)' },
              '50%': { transform: 'scale(1.16) translate3d(-1.5%, -1%, 0)' },
              '100%': { transform: 'scale(1.08) translate3d(0, 0, 0)' },
            },
            animation: 'heroKenBurns 32s ease-in-out infinite',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none', transform: 'none' },
          }}
        >
          <Image
            src={IMAGES.receptionAutumn.src}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            style={{ objectFit: 'cover', objectPosition: 'center' }}
          />
        </Box>
      </Box>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: {
            xs: `linear-gradient(180deg, ${withAlpha(gradientStops.tealDeep, 0.92)} 0%, ${withAlpha(palette.light.primary.dark, 0.88)} 60%, ${withAlpha(gradientStops.tealDeep, 0.95)} 100%)`,
            md: `linear-gradient(100deg, ${withAlpha(gradientStops.tealDeep, 0.96)} 0%, ${withAlpha(palette.light.primary.dark, 0.85)} 50%, ${withAlpha(palette.light.primary.main, 0.35)} 100%)`,
          },
          '[data-mui-color-scheme="dark"] &': {
            background: `linear-gradient(100deg, ${withAlpha('#0B0B0B', 0.95)} 0%, ${withAlpha('#141414', 0.85)} 55%, ${withAlpha('#141414', 0.45)} 100%)`,
          },
        }}
      />

      <Container sx={{ position: 'relative' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
            gap: 6,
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
                bgcolor: withAlpha(common.white, 0.12),
                border: `1px solid ${withAlpha(common.white, 0.18)}`,
              }}
            >
              <Verified sx={{ fontSize: 18, color: GOLD }} />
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
              }}
            >
              {SITE.tagline}
            </Typography>
            <Typography
              sx={{
                mt: { xs: 1.5, md: 2.5 },
                fontSize: { xs: 19, md: 23 },
                lineHeight: 1.45,
                color: withAlpha(common.white, 0.86),
                maxWidth: 600,
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {SITE.description}
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                Compare verified vendors across Uganda and book with escrow-protected payments.
              </Box>
            </Typography>

            <Box sx={{ mt: { xs: 3, md: 4.5 } }}>
              <HeroSearch categories={categories} regions={regions} />
            </Box>

            {shortcuts.length > 0 && (
              <Box sx={{ mt: { xs: 2.5, md: 3 } }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: withAlpha(common.white, 0.7),
                    mb: 1.25,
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
                  {shortcuts.map((c) => (
                    <li key={c.key}>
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
                          color: common.white,
                          fontSize: 16,
                          fontWeight: 600,
                          border: `1px solid ${withAlpha(common.white, 0.28)}`,
                          bgcolor: withAlpha(common.white, 0.06),
                          transition: 'background-color .2s ease, border-color .2s ease',
                          '& .chip-icon': { color: GOLD },
                          '&:hover': { bgcolor: withAlpha(common.white, 0.14), borderColor: GOLD },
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
                    </li>
                  ))}
                </Box>
              </Box>
            )}

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={{ xs: 1.5, sm: 3 }}
              alignItems={{ sm: 'center' }}
              sx={{ mt: { xs: 3, md: 4 }, color: withAlpha(common.white, 0.85) }}
            >
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={2}>
                {TRUST_SIGNALS.map((t) => (
                  <Stack key={t} direction="row" spacing={0.75} alignItems="center">
                    <Verified sx={{ fontSize: 18, color: GOLD }} />
                    <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{t}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>

            <Box
              component={NextLink}
              href="/apply"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                mt: { xs: 2.5, md: 3 },
                color: GOLD,
                fontSize: 17,
                fontWeight: 600,
                textDecoration: 'none',
                borderBottom: `1px solid ${withAlpha(GOLD, 0.4)}`,
                '& svg': { transition: 'transform .25s ease' },
                '&:hover svg': { transform: 'translateX(4px)' },
              }}
            >
              Are you a vendor? List your business on Sinnapi
              <ArrowForwardRounded sx={{ fontSize: 18 }} />
            </Box>
          </Box>

          {/* Editorial photo pair — large screens only; phones go straight to search. */}
          <Box sx={{ display: { xs: 'none', lg: 'block' }, position: 'relative', pl: 2 }}>
            <Box
              sx={{
                position: 'relative',
                aspectRatio: '4 / 5',
                borderRadius: '28px',
                overflow: 'hidden',
                boxShadow: `0 30px 60px ${withAlpha(common.black, 0.4)}`,
                border: `1px solid ${withAlpha(common.white, 0.18)}`,
              }}
            >
              <Image
                src={IMAGES.ceremonyAisle.src}
                alt={IMAGES.ceremonyAisle.alt}
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 1200px) 34vw, 1px"
                style={{ objectFit: 'cover' }}
              />
            </Box>
            <Box
              sx={{
                position: 'absolute',
                bottom: -36,
                left: -24,
                width: 190,
                aspectRatio: '1 / 1',
                borderRadius: '22px',
                overflow: 'hidden',
                border: `4px solid ${common.white}`,
                boxShadow: `0 18px 36px ${withAlpha(common.black, 0.4)}`,
              }}
            >
              <Image
                src={IMAGES.cakeHut.src}
                alt={IMAGES.cakeHut.alt}
                fill
                placeholder="blur"
                sizes="190px"
                style={{ objectFit: 'cover' }}
              />
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
