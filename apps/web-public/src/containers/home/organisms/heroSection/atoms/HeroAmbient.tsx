import { Box } from '@sinnapi/ui/atoms';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import { DARK } from '@/lib/heroStyle';

/**
 * Fine paper grain (SVG fractal noise), tiled. A data URI, so it costs no
 * request; at a few percent opacity it takes the digital flatness off the
 * canvas without reading as texture.
 */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const glowBase = {
  position: 'absolute',
  borderRadius: '50%',
  filter: 'blur(70px)',
  willChange: 'transform',
} as const;

/**
 * Depth behind the hero copy: two large blurred glows that drift very slowly
 * (teal mist behind the text, gold warmth behind the photos) plus a faint
 * grain. Decorative only. Dark mode keeps the charcoal scheme's no-hue rule:
 * the glows become faint neutral lifts. Motion stops under reduced motion
 * (global rule in globals.css).
 */
export default function HeroAmbient() {
  return (
    <Box
      aria-hidden
      sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}
    >
      <Box
        sx={{
          ...glowBase,
          width: { xs: 420, md: 620 },
          height: { xs: 420, md: 620 },
          top: { xs: -160, md: -220 },
          left: { xs: -160, md: -180 },
          bgcolor: withAlpha(palette.light.primary.lighter, 0.38),
          animation: 'sinnapi-glow-a 22s ease-in-out infinite alternate',
          [DARK]: { bgcolor: withAlpha(common.white, 0.05) },
        }}
      />
      <Box
        sx={{
          ...glowBase,
          display: { xs: 'none', lg: 'block' },
          width: 560,
          height: 560,
          top: '18%',
          right: -120,
          bgcolor: withAlpha(palette.light.secondary.lighter, 0.55),
          animation: 'sinnapi-glow-b 26s ease-in-out infinite alternate',
          [DARK]: { bgcolor: withAlpha(common.white, 0.035) },
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: GRAIN,
          opacity: 0.07,
          mixBlendMode: 'multiply',
          [DARK]: { opacity: 0.05, mixBlendMode: 'screen' },
        }}
      />
    </Box>
  );
}
