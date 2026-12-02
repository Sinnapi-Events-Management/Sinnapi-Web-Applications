import type { CSSProperties, ElementType, ReactNode } from 'react';
import { Box } from '@sinnapi/ui/atoms';
import type { Theme } from '@sinnapi/ui/theme';
import type { SxProps } from '@sinnapi/ui/system';
import type { RevealVariant } from '@/lib/motion';

type ScrollRevealProps = {
  children: ReactNode;
  /** Stagger delay in ms — use `staggerDelay(index)` from `@/lib/motion` for lists. */
  delay?: number;
  /** Travel distance in px for the directional variants. */
  y?: number;
  /** Entrance flavour. Defaults to a fade + lift. */
  variant?: RevealVariant;
  /** Rendered element (e.g. 'li', 'section'). Defaults to a div. */
  component?: ElementType;
  /** Extra styles merged onto the wrapper (e.g. `height: '100%'` for grid cells). */
  sx?: SxProps<Theme>;
};

/**
 * Reveal-on-scroll wrapper. A pure marker: it renders visible HTML tagged with
 * `data-reveal`, and the site-wide runtime (`@/lib/motion`) animates it in the
 * first time it enters the viewport. No client JS of its own, so it can wrap
 * server components without pulling them into the client bundle, and the
 * content is never hidden behind hydration.
 *
 * Don't wrap the hero / LCP image or headline — above-the-fold content should
 * paint immediately.
 */
export default function ScrollReveal({
  children,
  delay = 0,
  y = 24,
  variant = 'up',
  component = 'div',
  sx,
}: ScrollRevealProps) {
  const style = {
    '--reveal-delay': `${delay}ms`,
    '--reveal-distance': `${y}px`,
  } as CSSProperties;

  return (
    <Box component={component} data-reveal={variant} suppressHydrationWarning style={style} sx={sx}>
      {children}
    </Box>
  );
}
