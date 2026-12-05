import { Box, Typography } from '@sinnapi/ui/atoms';
import { gradientStops, palette, sectionSurface } from '@sinnapi/ui/tokens';
import Marquee from '@/components/atoms/marquee';

type EventRibbonProps = {
  items: string[];
  /**
   * 'stone' = calm neutral divider band under the hero: a cool-neutral step
   * away from the warm ivory CategoryGrid (not a darker beige of it), with
   * hairline edges so it reads as its own strip (deep teal text; gold only on
   * the small separators, so the brand gold stays an accent and doesn't
   * compete with the hero's "Find vendors" button);
   * 'light' = white paper ribbon with hairlines.
   */
  tone?: 'stone' | 'light';
  reverse?: boolean;
};

const TEAL_INK = palette.light.primary.dark;
/** Deepest brand gold: 3.8:1 on stone (secondary.dark only reaches 3.3:1). */
const GOLD_INK = gradientStops.goldDark;

/**
 * Slow italic ribbon of occasions or promises between sections — LAI's text
 * marquee, in the site serif. Decorative repetition of content that exists
 * elsewhere, so the whole band is hidden from assistive tech.
 */
export default function EventRibbon({ items, tone = 'stone', reverse }: EventRibbonProps) {
  if (items.length === 0) return null;
  const stone = tone === 'stone';

  return (
    <Box
      aria-hidden
      sx={{
        py: { xs: 1.75, md: 2.25 },
        bgcolor: stone ? sectionSurface.stone : 'background.paper',
        color: stone ? TEAL_INK : 'text.primary',
        borderBlock: 1,
        borderColor: stone ? sectionSurface.stoneBorder : 'divider',
        '& li[aria-hidden]': {
          color: stone ? GOLD_INK : palette.light.secondary.main,
        },
        // Dark mode keeps the neutral charcoal band; charcoal has no hue to
        // separate bands, so mark the ribbon's edges.
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: 'background.default',
          color: 'text.primary',
          borderBlock: 1,
          borderColor: 'divider',
          '& li[aria-hidden]': { color: 'secondary.main' },
        },
      }}
    >
      <Marquee
        speed={45}
        reverse={reverse}
        items={items.map((t) => (
          <Typography
            key={t}
            component="span"
            sx={{ fontSize: { xs: 22, md: 28 }, fontStyle: 'italic', letterSpacing: '0.01em' }}
          >
            {t}
          </Typography>
        ))}
      />
    </Box>
  );
}
