import NextLink from 'next/link';
import Image from 'next/image';
import { Box, Container, Typography } from '@sinnapi/ui/atoms';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { common, gradientStops, palette, withAlpha } from '@sinnapi/ui/tokens';
import ScrollReveal from '@/components/atoms/scrollReveal';
import SectionHeading from '@/components/molecules/sectionHeading';
import { staggerDelay } from '@/lib/motion';
import { OCCASIONS } from './data/occasions';

const GOLD = palette.light.secondary.light;

/**
 * "Plan by occasion" — tall photo cards (LAI's "Find Your Mood" pattern) that
 * open real events of that type. Desktop: four across with a slow zoom and a
 * sliding arrow on hover. Phones: a swipeable snap row that peeks the next
 * card, with a "Swipe" cue.
 */
export default function Occasions() {
  return (
    <Box component="section" aria-labelledby="home-occasions-title">
      <Container sx={{ py: { xs: 7, md: 10 } }}>
        <Box
          sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2 }}
        >
          <ScrollReveal>
            <SectionHeading
              id="home-occasions-title"
              overline="Plan by occasion"
              title="What are you celebrating?"
            />
          </ScrollReveal>
          <Typography
            aria-hidden
            sx={{
              display: { xs: 'block', md: 'none' },
              mb: 4.5,
              fontSize: 14,
              letterSpacing: '0.12em',
              color: 'text.secondary',
              whiteSpace: 'nowrap',
            }}
          >
            SWIPE →
          </Typography>
        </Box>

        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            display: { xs: 'flex', md: 'grid' },
            gridTemplateColumns: { md: 'repeat(4, 1fr)' },
            gap: { xs: 1.5, md: 2.5 },
            overflowX: { xs: 'auto', md: 'visible' },
            scrollSnapType: { xs: 'x mandatory', md: 'none' },
            mx: { xs: -2, sm: 0 },
            px: { xs: 2, sm: 0 },
            scrollPaddingLeft: 16,
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {OCCASIONS.map((o, i) => (
            <ScrollReveal
              key={o.type}
              component="li"
              delay={staggerDelay(i, 90)}
              sx={{
                flex: { xs: '0 0 78%', sm: '0 0 44%', md: 'initial' },
                scrollSnapAlign: 'start',
              }}
            >
              <Box
                component={NextLink}
                href={`/events?type=${encodeURIComponent(o.type)}`}
                sx={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  aspectRatio: '3 / 4',
                  p: { xs: 2.5, md: 3 },
                  borderRadius: '24px',
                  overflow: 'hidden',
                  textDecoration: 'none',
                  color: common.white,
                  bgcolor: 'primary.dark',
                  isolation: 'isolate',
                  '& .occ-img': { transition: 'transform 1.2s cubic-bezier(.16,1,.3,1)' },
                  '& .occ-arrow': {
                    transition:
                      'transform .35s cubic-bezier(.16,1,.3,1), background-color .25s ease',
                  },
                  '&:hover .occ-img': { transform: 'scale(1.07)' },
                  '&:hover .occ-arrow': {
                    transform: 'translateX(4px)',
                    bgcolor: GOLD,
                    color: palette.light.text.primary,
                  },
                  '&:focus-visible': { outline: `3px solid ${GOLD}`, outlineOffset: 3 },
                }}
              >
                <Image
                  className="occ-img"
                  src={o.image}
                  alt={o.alt}
                  fill
                  sizes="(min-width: 900px) 25vw, 78vw"
                  style={{ objectFit: 'cover', zIndex: -2 }}
                />
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: -1,
                    background: `linear-gradient(to top, ${withAlpha(gradientStops.tealDeep, 0.95)} 0%, ${withAlpha(gradientStops.tealDeep, 0.55)} 38%, transparent 70%)`,
                  }}
                />
                <Typography
                  sx={{
                    fontSize: { xs: '1.75rem', md: '1.9rem' },
                    fontWeight: 700,
                    lineHeight: 1.1,
                  }}
                >
                  {o.title}
                </Typography>
                <Typography
                  sx={{
                    mt: 0.75,
                    fontSize: 16,
                    lineHeight: 1.4,
                    color: withAlpha(common.white, 0.85),
                  }}
                >
                  {o.blurb}
                </Typography>
                <Box
                  className="occ-arrow"
                  aria-hidden
                  sx={{
                    mt: 2,
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    border: `1px solid ${withAlpha(common.white, 0.6)}`,
                  }}
                >
                  <ArrowForwardRounded sx={{ fontSize: 20 }} />
                </Box>
              </Box>
            </ScrollReveal>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
