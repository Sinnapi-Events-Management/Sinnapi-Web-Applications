'use client';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Box, Stack } from '@sinnapi/ui/atoms';
import { charcoalSurface } from '@sinnapi/ui/tokens';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import type { FaqAudience, FaqGroup } from '../types';
import FaqItem from './FaqItem';

type FaqTabsProps = {
  groups: FaqGroup[];
  /** Which audience's questions show first (e.g. Pricing opens on vendors). */
  defaultAudience: FaqAudience;
};

/**
 * "For clients / For vendors" switch over the question cards. A real ARIA
 * tablist (roving tabindex, ←/→/Home/End) styled as the same pill segment as
 * the pricing page's billing toggle. Every panel is rendered and the inactive
 * one is `hidden`, so all answers stay in the HTML for crawlers and the switch
 * never waits on anything.
 */
export default function FaqTabs({ groups, defaultAudience }: FaqTabsProps) {
  const [active, setActive] = useState<FaqAudience>(defaultAudience);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const tabId = (a: FaqAudience) => `${baseId}-tab-${a}`;
  const panelId = (a: FaqAudience) => `${baseId}-panel-${a}`;

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const last = groups.length - 1;
    const next =
      e.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : e.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(groups[next].audience);
    tabRefs.current[next]?.focus();
  };

  return (
    <Box>
      <Box
        role="tablist"
        aria-label="Questions for"
        sx={{
          display: 'inline-flex',
          // Full width on phones so each tab is a comfortable half-screen target.
          width: { xs: '100%', sm: 'auto' },
          p: 0.5,
          mb: { xs: 2.5, md: 3 },
          borderRadius: 999,
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          '[data-mui-color-scheme="dark"] &': {
            bgcolor: charcoalSurface.raised,
            borderColor: charcoalSurface.border,
          },
        }}
      >
        {groups.map(({ audience, label }, i) => {
          const selected = audience === active;
          return (
            <Box
              key={audience}
              component="button"
              type="button"
              role="tab"
              id={tabId(audience)}
              aria-selected={selected}
              aria-controls={panelId(audience)}
              tabIndex={selected ? 0 : -1}
              ref={(el: HTMLButtonElement | null) => {
                tabRefs.current[i] = el;
              }}
              onClick={() => setActive(audience)}
              onKeyDown={(e: KeyboardEvent) => onKeyDown(e, i)}
              sx={{
                all: 'unset',
                boxSizing: 'border-box',
                flex: { xs: 1, sm: 'none' },
                textAlign: 'center',
                minHeight: 44,
                px: { xs: 2, md: 3 },
                py: 1,
                borderRadius: 999,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '1rem',
                fontWeight: 600,
                color: selected ? 'primary.contrastText' : 'text.secondary',
                bgcolor: selected ? 'primary.main' : 'transparent',
                transition: 'background-color .2s ease, color .2s ease',
                WebkitTapHighlightColor: 'transparent',
                '&:hover': selected ? { bgcolor: 'primary.dark' } : { color: 'text.primary' },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                },
              }}
            >
              {label}
            </Box>
          );
        })}
      </Box>

      {groups.map(({ audience, faqs }) => (
        <Stack
          key={audience}
          role="tabpanel"
          id={panelId(audience)}
          aria-labelledby={tabId(audience)}
          hidden={audience !== active}
          spacing={1.5}
          sx={{ '&[hidden]': { display: 'none' } }}
        >
          {faqs.map((faq, i) => (
            // The reveal sits on a wrapper so its transform never fights the
            // card's own transitions. A hidden panel's cards reveal the first
            // time the tab is opened.
            <ScrollReveal key={faq.question} delay={staggerDelay(i)}>
              <FaqItem {...faq} />
            </ScrollReveal>
          ))}
        </Stack>
      ))}
    </Box>
  );
}
