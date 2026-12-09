import { Box, Container, Typography } from '@sinnapi/ui/atoms';
import { charcoalSurface, sectionSurface } from '@sinnapi/ui/tokens';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import { DARK } from '@/lib/heroStyle';
import CtaPanelCard from './molecules/CtaPanelCard';
import type { ClosingCtaProps } from './types';

const HEADING_ID = 'closing-cta-title';

/**
 * The one closing call to action every web-public page ends on, directly above
 * the footer.
 *
 * A light ivory section of white cards, so it stands apart from the dark teal
 * footer. The old teal photo band ran straight into the footer. Two panels put
 * the planner and vendor pitches side by side, each with its own ticks and
 * action. One panel becomes a single wide card for a page with one goal.
 * Copy is per page. Look and claims come from here, so the six closing bands
 * can't drift apart again. Server component; the cards fade in on scroll
 * through the site-wide reveal runtime.
 */
export default function ClosingCta({ title, subtitle, panels }: ClosingCtaProps) {
  const pair = panels.length === 2;

  return (
    <Box
      component="section"
      aria-labelledby={HEADING_ID}
      sx={{
        bgcolor: sectionSurface.soft,
        borderTop: '1px solid',
        borderColor: sectionSurface.softBorder,
        py: { xs: 7, md: 10 },
        // Dark: one step above the canvas, so the section still separates from
        // the canvas-dark footer under it; the cards sit a step higher again.
        [DARK]: { bgcolor: charcoalSurface.paper, borderColor: charcoalSurface.border },
      }}
    >
      <Container sx={{ maxWidth: { lg: 1120 } }}>
        {pair ? (
          <>
            <ScrollReveal
              sx={{ textAlign: 'center', maxWidth: 720, mx: 'auto', mb: { xs: 4, md: 6 } }}
            >
              <Typography id={HEADING_ID} component="h2" variant="h3">
                {title}
              </Typography>
              {subtitle && (
                <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>{subtitle}</Typography>
              )}
            </ScrollReveal>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2, minmax(0,1fr))' },
                gap: { xs: 2.5, md: 3 },
              }}
            >
              {panels.map((panel, i) => (
                <ScrollReveal key={panel.audience} delay={staggerDelay(i)} sx={{ height: '100%' }}>
                  <CtaPanelCard panel={panel} layout="pair" tone={i === 0 ? 'gold' : 'teal'} />
                </ScrollReveal>
              ))}
            </Box>
          </>
        ) : (
          <ScrollReveal>
            <CtaPanelCard
              panel={panels[0]}
              layout="single"
              heading={{ id: HEADING_ID, title, subtitle }}
            />
          </ScrollReveal>
        )}
      </Container>
    </Box>
  );
}
