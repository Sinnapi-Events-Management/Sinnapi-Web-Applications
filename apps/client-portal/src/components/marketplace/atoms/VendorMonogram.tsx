import { Box } from '@sinnapi/ui';
import { GOLD_TONE } from '@sinnapi/ui/tokens';

/** Up to two initials from a business name ("Nungi cakes" → "NC"). */
function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join('') || 'S'
  );
}

type Props = {
  name: string;
  /** `cover` fills the card's media box; `badge` is the small round logo stand-in. */
  variant?: 'cover' | 'badge';
};

/**
 * The branded stand-in for a vendor with no photo and no logo (or whose image
 * failed to load): their initials on the pale gold tone. Replaces the stock
 * purple placeholder, which made half the grid look unfinished.
 */
export default function VendorMonogram({ name, variant = 'cover' }: Props) {
  const cover = variant === 'cover';
  return (
    <Box
      role="img"
      aria-label={name}
      sx={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        bgcolor: GOLD_TONE.light.bg,
        color: GOLD_TONE.light.fg,
        backgroundImage: cover
          ? `radial-gradient(circle at 20% 15%, ${GOLD_TONE.light.border} 0, transparent 55%),
             radial-gradient(circle at 85% 90%, ${GOLD_TONE.light.border} 0, transparent 50%)`
          : 'none',
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: '#1F1C16',
          color: GOLD_TONE.dark.fg,
          backgroundImage: 'none',
        },
      }}
    >
      <Box
        component="span"
        aria-hidden
        sx={{
          fontFamily: 'inherit',
          fontWeight: 600,
          fontSize: cover ? 44 : 16,
          letterSpacing: cover ? 2 : 0.5,
          lineHeight: 1,
          fontVariantNumeric: 'lining-nums',
        }}
      >
        {initials(name)}
      </Box>
    </Box>
  );
}
