import type { ReactNode } from 'react';
import { Box, Typography } from '@sinnapi/ui/atoms';
import type { Theme } from '@sinnapi/ui/theme';
import type { SxProps } from '@sinnapi/ui/system';
import { charcoalSurface, common, palette, withAlpha } from '@sinnapi/ui/tokens';
import { DARK, DARK_GOLD, TEAL, TEAL_INK } from '@/lib/heroStyle';

type HeroFactCardProps = {
  icon: ReactNode;
  title: string;
  detail: string;
  /** Seconds offset for the float, so two cards never bob in step. */
  floatDelay?: number;
  sx?: SxProps<Theme>;
};

/**
 * Small floating card over the hero mosaic. It states a fixed product fact
 * (no counts, ratings or names), so it never needs live data and can't go stale.
 * It bobs gently; the outer box positions it, the inner one floats.
 */
export default function HeroFactCard({
  icon,
  title,
  detail,
  floatDelay = 0,
  sx,
}: HeroFactCardProps) {
  return (
    <Box sx={[{ position: 'absolute', zIndex: 2 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          py: 1.25,
          pl: 1.25,
          pr: 2.25,
          borderRadius: '18px',
          bgcolor: withAlpha(common.white, 0.92),
          backdropFilter: 'blur(10px)',
          border: `1px solid ${withAlpha(TEAL, 0.1)}`,
          boxShadow: `0 18px 40px ${withAlpha(TEAL_INK, 0.16)}`,
          animation: `sinnapi-float 7s ease-in-out ${floatDelay}s infinite`,
          [DARK]: {
            bgcolor: withAlpha(charcoalSurface.raised, 0.92),
            borderColor: 'divider',
            boxShadow: `0 18px 40px ${withAlpha(common.black, 0.5)}`,
          },
        }}
      >
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 40,
            height: 40,
            flexShrink: 0,
            borderRadius: '12px',
            bgcolor: palette.light.primary.lightest,
            color: TEAL,
            '& svg': { fontSize: 22 },
            [DARK]: { bgcolor: withAlpha(DARK_GOLD, 0.14), color: DARK_GOLD },
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
              lineHeight: 1.2,
              color: TEAL_INK,
              [DARK]: { color: 'text.primary' },
            }}
          >
            {title}
          </Typography>
          <Typography
            sx={{
              fontSize: 14,
              lineHeight: 1.3,
              color: palette.light.text.secondary,
              [DARK]: { color: 'text.secondary' },
            }}
          >
            {detail}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
