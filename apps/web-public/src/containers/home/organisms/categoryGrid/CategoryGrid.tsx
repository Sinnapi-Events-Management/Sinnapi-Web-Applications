import NextLink from 'next/link';
import { Box, Container, Typography } from '@sinnapi/ui/atoms';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import ScrollReveal from '@/components/atoms/scrollReveal';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { staggerDelay } from '@/lib/motion';
import type { CategoryOption } from '@/lib/types';

type CategoryGridProps = {
  /** Already ranked by getHomeData (most vendors first). */
  categories: CategoryOption[];
  /** Total active categories, for the "See all" tile. */
  total: number;
};

/** Tiles shown before "See all": 2 rows of 6 on desktop, 3 rows of 3 on phones. */
const DESKTOP_TILES = 11;
const MOBILE_TILES = 8;

const WHITE = common.white;
const GOLD = palette.light.secondary.light;
const DARK = '[data-mui-color-scheme="dark"] &';

const tileSx = {
  position: 'relative',
  height: '100%',
  minHeight: { xs: 128, sm: 156, md: 196 },
  px: { xs: 1, md: 2 },
  py: { xs: 2, md: 3 },
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: { xs: 1.25, md: 2.25 },
  textAlign: 'center',
  textDecoration: 'none',
  color: WHITE,
  borderRadius: { xs: '20px', md: '28px' },
  border: `1px solid ${withAlpha(WHITE, 0.55)}`,
  transition:
    'transform .35s cubic-bezier(.16,1,.3,1), background-color .25s ease, border-color .25s ease, box-shadow .35s ease',
  '& .cat-icon': {
    color: GOLD,
    transition: 'transform .45s cubic-bezier(.16,1,.3,1)',
  },
  '&:hover, &:focus-visible': {
    transform: 'translateY(-6px)',
    bgcolor: withAlpha(WHITE, 0.07),
    borderColor: GOLD,
    boxShadow: `0 18px 40px ${withAlpha(common.black, 0.25)}`,
  },
  '&:hover .cat-icon, &:focus-visible .cat-icon': { transform: 'scale(1.08) rotate(-3deg)' },
  '&:focus-visible': { outline: `2px solid ${GOLD}`, outlineOffset: 3 },
  [DARK]: {
    borderColor: withAlpha(WHITE, 0.14),
    '& .cat-icon': { color: palette.dark.secondary.main },
  },
} as const;

/**
 * "Browse by category" band — rounded outline tiles with hand-drawn gold line
 * icons on solid brand teal (dark mode: charcoal with hairline tiles). Each
 * icon draws itself in as its tile reveals. Tiles are ranked by live vendor
 * counts, and the last tile always leads to the full directory.
 */
export default function CategoryGrid({ categories, total }: CategoryGridProps) {
  if (categories.length === 0) return null;
  const shown = categories.slice(0, DESKTOP_TILES);

  return (
    <Box
      component="section"
      aria-labelledby="home-categories-title"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'primary.main',
        color: WHITE,
        backgroundImage: `radial-gradient(60% 80% at 85% 0%, ${withAlpha(GOLD, 0.12)}, transparent 70%), radial-gradient(50% 70% at 0% 100%, ${withAlpha(common.black, 0.25)}, transparent 70%)`,
        [DARK]: { bgcolor: 'background.paper', backgroundImage: 'none' },
      }}
    >
      <Container sx={{ py: { xs: 7, md: 11 } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { md: 'flex-end' },
            justifyContent: 'space-between',
            gap: 2,
            mb: { xs: 4, md: 6 },
          }}
        >
          <ScrollReveal>
            <Typography
              variant="overline"
              sx={{ color: GOLD, letterSpacing: '0.18em', [DARK]: { color: 'secondary.main' } }}
            >
              Every service, one marketplace
            </Typography>
            <Typography id="home-categories-title" variant="h2" sx={{ mt: 0.5, color: 'inherit' }}>
              Browse by category
            </Typography>
            <Typography sx={{ mt: 1.5, maxWidth: 560, color: withAlpha(WHITE, 0.78) }}>
              Decor, catering, gowns, sound and more — verified vendors for every part of your
              event.
            </Typography>
          </ScrollReveal>
        </Box>

        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(3, 1fr)',
              sm: 'repeat(4, 1fr)',
              md: 'repeat(6, 1fr)',
            },
            gap: { xs: 1.25, sm: 2, md: 2.5 },
          }}
        >
          {shown.map((category, i) => (
            <ScrollReveal
              key={category.key}
              component="li"
              variant="scale"
              delay={staggerDelay(i, 55)}
              sx={{
                // Phones show 8 + "See all" (3 even rows); tablets 11 + "See all" (3 rows of 4).
                display: { xs: i < MOBILE_TILES ? 'block' : 'none', sm: 'block' },
              }}
            >
              <Box
                component={NextLink}
                href={`/vendors?category=${encodeURIComponent(category.key)}`}
                sx={tileSx}
              >
                <Box className="cat-icon" sx={{ display: 'grid', placeItems: 'center' }}>
                  <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                    <CategoryIcon categoryKey={category.key} size={44} />
                  </Box>
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                    <CategoryIcon categoryKey={category.key} size={72} strokeWidth={1.75} />
                  </Box>
                </Box>
                <Typography
                  component="span"
                  sx={{
                    fontSize: { xs: '0.98rem', md: '1.15rem' },
                    fontWeight: 600,
                    lineHeight: 1.2,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {category.name}
                </Typography>
              </Box>
            </ScrollReveal>
          ))}

          <ScrollReveal component="li" variant="scale" delay={staggerDelay(shown.length, 55)}>
            <Box
              component={NextLink}
              href="/vendors"
              sx={{
                ...tileSx,
                borderStyle: 'dashed',
                '& .see-all-arrow': { transition: 'transform .3s ease' },
                '&:hover .see-all-arrow': { transform: 'translateX(4px)' },
              }}
            >
              <Box
                className="cat-icon"
                sx={{
                  width: { xs: 44, md: 64 },
                  height: { xs: 44, md: 64 },
                  borderRadius: '50%',
                  border: `1.5px solid ${GOLD}`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ArrowForward className="see-all-arrow" sx={{ fontSize: { xs: 22, md: 30 } }} />
              </Box>
              <Typography
                component="span"
                sx={{
                  fontSize: { xs: '0.98rem', md: '1.15rem' },
                  fontWeight: 600,
                  lineHeight: 1.2,
                }}
              >
                See all {total > 0 ? total : ''} categories
              </Typography>
            </Box>
          </ScrollReveal>
        </Box>
      </Container>
    </Box>
  );
}
