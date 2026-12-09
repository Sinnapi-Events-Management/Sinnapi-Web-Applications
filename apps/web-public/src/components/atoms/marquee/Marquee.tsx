import { Fragment, type ReactNode } from 'react';
import { Box } from '@sinnapi/ui/atoms';
import type { Theme } from '@sinnapi/ui/theme';
import type { SxProps } from '@sinnapi/ui/system';

type MarqueeProps = {
  /** Items to scroll; rendered twice so the loop is seamless. */
  items: ReactNode[];
  /** Separator between items (e.g. a diamond glyph); `null` for none. */
  separator?: ReactNode;
  /** Seconds for one full loop — longer is calmer. */
  speed?: number;
  /** Scroll right-to-left (default) or left-to-right. */
  reverse?: boolean;
  sx?: SxProps<Theme>;
};

/**
 * Infinite horizontal ribbon of text or logos, pure CSS (no client JS).
 * The track holds two identical copies and slides by -50%, so the seam is
 * invisible. Pauses on hover/focus; under reduced motion the global rule in
 * globals.css stops it, leaving a static row that fades at both edges.
 * The duplicate copy is aria-hidden so screen readers read the list once.
 */
export default function Marquee({
  items,
  separator = '◆',
  speed = 40,
  reverse = false,
  sx,
}: MarqueeProps) {
  const row = (hidden: boolean) => (
    <Box
      component="ul"
      aria-hidden={hidden || undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        gap: { xs: 3, md: 4 },
        pr: { xs: 3, md: 4 },
        m: 0,
        p: 0,
        listStyle: 'none',
      }}
    >
      {items.map((item, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <Fragment key={i}>
          <Box component="li" sx={{ whiteSpace: 'nowrap' }}>
            {item}
          </Box>
          {separator !== null && (
            <Box component="li" aria-hidden sx={{ opacity: 0.5, fontSize: '0.7em' }}>
              {separator}
            </Box>
          )}
        </Fragment>
      ))}
    </Box>
  );

  return (
    <Box
      sx={[
        {
          overflow: 'hidden',
          maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
          '&:hover > div, &:focus-within > div': { animationPlayState: 'paused' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          display: 'flex',
          width: 'max-content',
          animation: `sinnapi-marquee ${speed}s linear infinite`,
          animationDirection: reverse ? 'reverse' : 'normal',
        }}
      >
        {row(false)}
        {row(true)}
      </Box>
    </Box>
  );
}
