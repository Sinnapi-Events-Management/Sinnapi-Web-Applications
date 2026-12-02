import { Box, Typography } from '@sinnapi/ui/atoms';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import Marquee from '@/components/atoms/marquee';

type EventRibbonProps = {
  items: string[];
  /** 'dark' = teal ribbon with gold glyphs; 'light' = paper ribbon. */
  tone?: 'dark' | 'light';
  reverse?: boolean;
};

/**
 * Slow italic ribbon of occasions or promises between sections — LAI's text
 * marquee, in the site serif. Decorative repetition of content that exists
 * elsewhere, so the whole band is hidden from assistive tech.
 */
export default function EventRibbon({ items, tone = 'dark', reverse }: EventRibbonProps) {
  if (items.length === 0) return null;
  const dark = tone === 'dark';

  return (
    <Box
      aria-hidden
      sx={{
        py: { xs: 1.75, md: 2.25 },
        bgcolor: dark ? 'primary.dark' : 'background.paper',
        color: dark ? withAlpha(common.white, 0.92) : 'text.primary',
        borderBlock: dark ? 0 : 1,
        borderColor: 'divider',
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: 'background.default',
          color: 'text.primary',
        },
        '& li[aria-hidden]': {
          color: dark ? palette.light.secondary.light : palette.light.secondary.main,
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
