import { Box, Container, Typography } from '@sinnapi/ui/atoms';
import CountUp from '@/components/atoms/countUp';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import { STATS } from './data/stats';

/**
 * Proof band — four figures that count up the first time they scroll into
 * view (real value in the HTML; see CountUp). Hairline-divided row on paper,
 * gold icons, serif numerals, matching the editorial tone of the page.
 */
export default function StatsBand() {
  return (
    <Box
      component="section"
      aria-label="Sinnapi in numbers"
      sx={{ bgcolor: 'background.paper', borderBlock: 1, borderColor: 'divider' }}
    >
      <Container sx={{ py: { xs: 5, md: 7 } }}>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            rowGap: 4,
          }}
        >
          {STATS.map((s, i) => {
            const Icon = s.icon;
            return (
              <ScrollReveal
                key={s.label}
                delay={staggerDelay(i, 90)}
                sx={{
                  textAlign: 'center',
                  px: 2,
                  borderLeft: { md: i === 0 ? 0 : 1 },
                  borderColor: { md: 'divider' },
                }}
              >
                <Icon aria-hidden sx={{ color: 'secondary.main', fontSize: { xs: 28, md: 32 } }} />
                <Typography
                  component="dd"
                  sx={{
                    m: 0,
                    mt: 0.5,
                    fontWeight: 700,
                    lineHeight: 1,
                    fontSize: { xs: '2.6rem', md: '3.4rem' },
                    color: 'primary.main',
                    '[data-mui-color-scheme="dark"] &': { color: 'text.primary' },
                  }}
                >
                  <CountUp value={s.value} decimals={s.decimals} suffix={s.suffix} />
                </Typography>
                <Typography
                  component="dt"
                  sx={{
                    mt: 1,
                    fontSize: 14,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                  }}
                >
                  {s.label}
                </Typography>
              </ScrollReveal>
            );
          })}
        </Box>
      </Container>
    </Box>
  );
}
