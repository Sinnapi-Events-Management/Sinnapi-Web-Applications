import NextLink from 'next/link';
import { Box, Button, Container } from '@sinnapi/ui/atoms';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ScrollReveal from '@/components/atoms/scrollReveal';
import SectionHeading from '@/components/molecules/sectionHeading';
import { mutedSurface } from '@/lib/sx';
import AudienceSwitch from './molecules/AudienceSwitch';
import StepPath from './molecules/StepPath';
import { AUDIENCES } from './data/audiences';
import { ROOT_CLASS } from './utils/selectors';

const TITLE_ID = 'home-how-title';

/**
 * Home "How it works" teaser. One audience at a time — a segmented switch
 * picks clients or vendors, and that path's four steps run as a connected
 * line (horizontal on desktop, a rail on phones) that draws in on scroll.
 * Each path ends in its own next action; the full story stays on
 * /how-it-works, which uses card timelines, so this deliberately looks
 * lighter.
 *
 * Server component: the switch is native radios + `:has()`, the reveal is the
 * site-wide runtime — no client JS ships from this section.
 */
export default function HowItWorks() {
  return (
    <Box
      component="section"
      aria-labelledby={TITLE_ID}
      className={ROOT_CLASS}
      sx={{ ...mutedSurface, borderTop: 1, borderColor: 'divider' }}
    >
      <Container sx={{ py: { xs: 7, md: 10 } }}>
        <ScrollReveal>
          <SectionHeading
            id={TITLE_ID}
            align="center"
            overline="How it works"
            title="Simple, safe, built on trust"
            subtitle="Whether you're planning an event or growing your business, getting started takes minutes."
          />
        </ScrollReveal>

        <ScrollReveal delay={80}>
          <AudienceSwitch audiences={AUDIENCES} />
        </ScrollReveal>

        {AUDIENCES.map((a) => (
          <StepPath key={a.id} audience={a} />
        ))}

        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Button
            component={NextLink}
            href="/how-it-works"
            variant="text"
            // Inline text, not a flex endIcon: on narrow phones the label
            // wraps, and the arrow stays glued to the last word.
            sx={{ display: 'inline-block', textAlign: 'center', textWrap: 'balance' }}
          >
            Learn more about how Sinnapi{' '}
            <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
              works
              <ArrowForwardRounded
                aria-hidden
                sx={{ fontSize: '1.15em', ml: 0.75, verticalAlign: '-0.2em' }}
              />
            </Box>
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
