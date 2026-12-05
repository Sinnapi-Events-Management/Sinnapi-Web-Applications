import NextLink from 'next/link';
import { Box, Button, Typography } from '@sinnapi/ui/atoms';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import { goldFillLabel } from '@/lib/sx';
import type { Audience } from '../data/audiences';
import { HAS_SUPPORT, ROOT, radioId, visuallyHidden } from '../utils/selectors';

/** Node sizes per layout; the connector geometry is derived from them. */
const NODE_XS = 48;
const NODE_MD = 64;
/** Grid column gap on desktop (theme spacing 4). */
const GAP_MD = 32;
/** Breathing room between a node's edge and its connector. */
const LINK_INSET = 10;

/**
 * One audience's four steps as a connected path: a vertical rail on phones,
 * a horizontal row on desktop. Each step reveals with a stagger, and the gold
 * segment to the next step draws itself in just after — so the line "travels"
 * through the process as it scrolls into view. Reduced motion / no JS: the
 * runtime never arms, so every segment is simply drawn.
 *
 * The panel listens to the AudienceSwitch radios through `:has()`; without
 * `:has()` support both panels show, each with a visible heading.
 */
export default function StepPath({ audience }: { audience: Audience }) {
  const { id, heading, steps, cta } = audience;
  const headingId = `home-how-${id}-heading`;

  return (
    <Box
      aria-labelledby={headingId}
      sx={{
        '& + &': { mt: 8 },
        [HAS_SUPPORT]: {
          [`${ROOT}:not(:has(#${radioId(id)}:checked)) &`]: { display: 'none' },
          '& + &': { mt: 0 },
        },
      }}
    >
      <Typography
        id={headingId}
        component="h3"
        variant="h5"
        sx={{ mb: 3, [HAS_SUPPORT]: visuallyHidden }}
      >
        {heading}
      </Typography>

      <Box
        component="ol"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: `repeat(${steps.length}, minmax(0, 1fr))`,
          },
          columnGap: `${GAP_MD}px`,
        }}
      >
        {steps.map(({ Icon, title, body }, i) => {
          const isLast = i === steps.length - 1;
          return (
            <ScrollReveal
              key={title}
              component="li"
              delay={staggerDelay(i, 120)}
              sx={{
                position: 'relative',
                display: { xs: 'grid', md: 'flex' },
                gridTemplateColumns: `${NODE_XS}px minmax(0, 1fr)`,
                columnGap: 2,
                flexDirection: 'column',
                alignItems: { xs: 'start', md: 'center' },
                textAlign: { xs: 'left', md: 'center' },
                pb: { xs: isLast ? 0 : 3.5, md: 0 },
                // Connector draws in after its step lands.
                'html[data-motion] &:not([data-revealed]) .home-how-fill': {
                  transform: { xs: 'scaleY(0)', md: 'scaleX(0)' },
                },
              }}
            >
              {!isLast && (
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    bgcolor: 'divider',
                    overflow: 'hidden',
                    borderRadius: 1,
                    // Phone: vertical, from under this node to the next node.
                    left: { xs: NODE_XS / 2 - 1, md: `calc(50% + ${NODE_MD / 2 + LINK_INSET}px)` },
                    top: { xs: NODE_XS + LINK_INSET / 2, md: NODE_MD / 2 - 1 },
                    bottom: { xs: LINK_INSET / 2, md: 'auto' },
                    width: { xs: 2, md: `calc(100% + ${GAP_MD - NODE_MD - 2 * LINK_INSET}px)` },
                    height: { xs: 'auto', md: 2 },
                  }}
                >
                  <Box
                    className="home-how-fill"
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      bgcolor: 'secondary.main',
                      transformOrigin: { xs: 'top', md: 'left' },
                      transition:
                        'transform 700ms var(--reveal-ease) calc(var(--reveal-delay, 0ms) + 320ms)',
                    }}
                  />
                </Box>
              )}

              {/* Step node: outline icon in a ring, gold step number badge. */}
              <Box
                sx={{
                  position: 'relative',
                  flexShrink: 0,
                  width: { xs: NODE_XS, md: NODE_MD },
                  height: { xs: NODE_XS, md: NODE_MD },
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'primary.main',
                  bgcolor: 'background.paper',
                  border: '1.5px solid',
                  borderColor: 'primary.main',
                  boxShadow: 1,
                  '[data-mui-color-scheme="dark"] &': { bgcolor: 'background.default' },
                }}
              >
                <Icon sx={{ fontSize: { xs: 22, md: 28 } }} />
                <Box
                  aria-hidden
                  sx={{
                    ...goldFillLabel,
                    position: 'absolute',
                    top: -4,
                    right: -6,
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'secondary.main',
                    fontSize: 13,
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  {i + 1}
                </Box>
              </Box>

              <Box sx={{ mt: { xs: 0.5, md: 2.5 }, maxWidth: { md: 260 } }}>
                <Typography component="h4" variant="h6" sx={{ fontWeight: 600, lineHeight: 1.25 }}>
                  <Box component="span" sx={visuallyHidden}>
                    {`Step ${i + 1}: `}
                  </Box>
                  {title}
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mt: 0.75 }}>
                  {body}
                </Typography>
              </Box>
            </ScrollReveal>
          );
        })}
      </Box>

      <ScrollReveal delay={200} sx={{ mt: { xs: 5, md: 6 }, textAlign: 'center' }}>
        <Button
          component={NextLink}
          href={cta.href}
          variant="contained"
          size="large"
          endIcon={<ArrowForwardRounded />}
          sx={{ width: { xs: '100%', sm: 'auto' }, px: 4 }}
        >
          {cta.label}
        </Button>
      </ScrollReveal>
    </Box>
  );
}
