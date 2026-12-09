'use client';
import { useId, useState } from 'react';
import NextLink from 'next/link';
import { Box, Link, Typography } from '@sinnapi/ui/atoms';
import { charcoalSurface } from '@sinnapi/ui/tokens';
import { goldFillLabel } from '@/lib/sx';
import type { Faq } from '../types';

const EASE = 'cubic-bezier(.2,.7,.2,1)';
const DURATION = '.32s';

/**
 * One question as a soft card. Follows the WAI-ARIA accordion pattern —
 * `h3 > button[aria-expanded]` controlling a labelled region — rather than
 * MUI v5's Accordion, whose summary is a `div role="button"` with no heading,
 * so screen-reader users could not jump question to question.
 *
 * The answer stays in the DOM (crawlable, no layout jump on open) and folds
 * with a `grid-template-rows` 0fr → 1fr transition. `visibility` flips at the
 * right end of that transition, so a closed answer is out of the tab order and
 * the accessibility tree. Several cards can be open at once: forcing one-at-a-
 * time takes control away from readers comparing answers.
 */
export default function FaqItem({ question, answer, link }: Faq) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonId = `${id}-q`;
  const panelId = `${id}-a`;

  return (
    <Box
      data-open={open || undefined}
      sx={{
        position: 'relative',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: '12px',
        overflow: 'hidden',
        transition: `border-color ${DURATION} ease, box-shadow ${DURATION} ease`,
        // Gold accent edge on the open card.
        '&::before': {
          content: '""',
          position: 'absolute',
          insetBlock: 0,
          left: 0,
          width: 3,
          bgcolor: 'secondary.main',
          transform: 'scaleY(0)',
          transformOrigin: 'top',
          transition: `transform ${DURATION} ${EASE}`,
        },
        '&:hover': { borderColor: 'text.disabled' },
        '&[data-open]': {
          borderColor: 'secondary.main',
          boxShadow: '0 12px 32px rgba(26,19,32,0.07)',
          '&::before': { transform: 'scaleY(1)' },
        },
        // Dark: the section itself is `background.paper`, so cards step up to
        // the raised charcoal level with its own hairline; depth comes from
        // lightness, not shadow.
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: charcoalSurface.raised,
          borderColor: charcoalSurface.border,
          '&:hover': { borderColor: 'text.disabled' },
          '&[data-open]': { borderColor: 'secondary.main', boxShadow: 'none' },
        },
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
          '&::before': { transition: 'none' },
        },
      }}
    >
      <Typography component="h3" variant="subtitle1" sx={{ m: 0 }}>
        <Box
          component="button"
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          sx={{
            all: 'unset',
            boxSizing: 'border-box',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            minHeight: 56,
            px: { xs: 2, sm: 3 },
            py: { xs: 1.75, sm: 2.25 },
            cursor: 'pointer',
            color: 'text.primary',
            font: 'inherit',
            fontWeight: 600,
            textAlign: 'left',
            WebkitTapHighlightColor: 'transparent',
            '&:focus-visible': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: -2,
              borderRadius: '12px',
            },
          }}
        >
          <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
            {question}
          </Box>
          <PlusMinus open={open} />
        </Box>
      </Typography>

      <Box
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        sx={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          visibility: open ? 'visible' : 'hidden',
          transition: `grid-template-rows ${DURATION} ${EASE}, visibility ${DURATION}`,
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <Box sx={{ minHeight: 0, overflow: 'hidden' }}>
          <Box sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2.25, sm: 2.75 }, pr: { sm: 9 } }}>
            <Typography color="text.secondary" sx={{ maxWidth: '68ch' }}>
              {answer}
            </Typography>
            {link && (
              <Link
                component={NextLink}
                href={link.href}
                underline="hover"
                sx={{ display: 'inline-block', mt: 1.5, fontWeight: 600 }}
              >
                {link.label} →
              </Link>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Round +/− toggle: the vertical bar turns flat to make the minus. Gold-filled
 * when open, with the AA-safe label colour used for every gold fill on the site.
 */
function PlusMinus({ open }: { open: boolean }) {
  const bar = {
    content: '""',
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 12,
    height: 2,
    borderRadius: 1,
    bgcolor: 'currentColor',
    transition: `transform ${DURATION} ${EASE}`,
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  } as const;

  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: 32,
        height: 32,
        borderRadius: '50%',
        border: 1,
        borderColor: open ? 'secondary.main' : 'divider',
        bgcolor: open ? 'secondary.main' : 'transparent',
        color: 'text.secondary',
        transition: `background-color ${DURATION} ease, border-color ${DURATION} ease`,
        ...(open && goldFillLabel),
        '&::before': { ...bar, transform: 'translate(-50%, -50%)' },
        '&::after': {
          ...bar,
          transform: `translate(-50%, -50%) rotate(${open ? 0 : 90}deg)`,
        },
      }}
    />
  );
}
