import type { ReactNode } from 'react';
import { Box, Container, Typography } from '@sinnapi/ui/atoms';
import ScrollReveal from '@/components/atoms/scrollReveal';
import JsonLd from '@/lib/seo/JsonLd';
import { faqSchema } from '@/lib/seo/schema';
import { mutedSurface } from '@/lib/sx';
import { DEFAULT_FAQ_AUDIENCE, FAQ_GROUPS } from './data/faqs';
import FaqHelpCard, { type FaqHelpAction } from './molecules/FaqHelpCard';
import FaqTabs from './molecules/FaqTabs';
import type { FaqAudience } from './types';

type FaqSectionProps = {
  /** Small primary-coloured kicker above the title. */
  overline: string;
  /** Section title. */
  title: string;
  /** Heading level of the title: h2 in a page section, h1 when it is the page (/faq). */
  titleComponent?: 'h1' | 'h2';
  /** Supporting copy under the title — plain text or rich nodes (e.g. links). */
  subtitle?: ReactNode;
  /** Which tab opens first. Defaults to clients. */
  defaultAudience?: FaqAudience;
  /** Primary button of the help card. Defaults to "Contact us" → /contact. */
  helpAction?: FaqHelpAction;
};

/** Clears the sticky public navbar (utility bar + toolbar), like `scrollAnchor`. */
const STICKY_TOP = 132;

/**
 * Shared FAQ section — single source of truth for FAQ presentation on every
 * page (home, how-it-works, contact, pricing); callers supply only the copy.
 *
 * Desktop: heading + "Still have questions?" card on the left, sticky so they
 * stay in view beside a long list; client/vendor tabs and question cards on
 * the right. Phone: heading → questions → help card, so the questions come
 * before the fallback. The left column is `display: contents` below `md`,
 * which lets its two children take part in the outer grid's ordering.
 */
export default function FaqSection({
  overline,
  title,
  subtitle,
  titleComponent = 'h2',
  defaultAudience = DEFAULT_FAQ_AUDIENCE,
  helpAction,
}: FaqSectionProps) {
  return (
    <Box sx={{ ...mutedSurface, borderTop: 1, borderColor: 'divider' }}>
      {/* Every question in every tab is in the HTML (the inactive tab is only
          `hidden`), so the FAQPage data describes exactly what the page shows —
          the Q&A format answer engines quote most readily. */}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          ...faqSchema(FAQ_GROUPS.flatMap((group) => group.faqs)),
        }}
      />
      <Container sx={{ py: { xs: 6, md: 9 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,4fr) minmax(0,8fr)' },
            columnGap: { md: 6, lg: 8 },
            rowGap: { xs: 4, md: 0 },
            alignItems: 'start',
          }}
        >
          <Box
            sx={{
              display: { xs: 'contents', md: 'flex' },
              flexDirection: 'column',
              gap: 4,
              position: { md: 'sticky' },
              top: { md: STICKY_TOP },
            }}
          >
            <ScrollReveal sx={{ order: { xs: 0, md: 'initial' } }}>
              <Typography variant="overline" color="primary">
                {overline}
              </Typography>
              <Typography variant="h2" component={titleComponent} sx={{ mt: 0.5 }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography component="div" color="text.secondary" sx={{ mt: 2 }}>
                  {subtitle}
                </Typography>
              )}
            </ScrollReveal>
            <ScrollReveal delay={120} sx={{ order: { xs: 2, md: 'initial' } }}>
              <FaqHelpCard contact={helpAction} />
            </ScrollReveal>
          </Box>

          <Box sx={{ order: { xs: 1, md: 'initial' } }}>
            <FaqTabs groups={FAQ_GROUPS} defaultAudience={defaultAudience} />
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
