import { useState, type ReactNode } from 'react';
import { Box } from '@sinnapi/ui';
import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import CakeOutlined from '@mui/icons-material/CakeOutlined';
import BusinessCenterOutlined from '@mui/icons-material/BusinessCenterOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import ChurchOutlined from '@mui/icons-material/ChurchOutlined';
import MusicNoteOutlined from '@mui/icons-material/MusicNoteOutlined';

type Props = {
  coverUrl: string | null;
  /** The occasion key/name: picks the fallback tint and motif. */
  occasion: string | null;
  /** Closed events read as set aside: the band is desaturated. */
  muted?: boolean;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  bottomLeft?: ReactNode;
  bottomRight?: ReactNode;
};

/**
 * Quiet tints for events with no photo, one per occasion so a grid of them
 * is not a wall of identical grey. Light pastels only in light mode; dark mode
 * gets one neutral charcoal gradient (gold or colour washes read muddy on
 * charcoal — see the portal colour system).
 */
const TINTS = [
  ['#F1E8D6', '#E3D2AE'], // sand
  ['#E0EAE2', '#C3D6C8'], // sage
  ['#E1E6EF', '#C7D0E0'], // slate
  ['#F0E0D8', '#DFC3B5'], // clay
  ['#E7E1EF', '#CDC2DF'], // dusk
] as const;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function motif(occasion: string) {
  const k = occasion.toLowerCase();
  if (/wedding|introduction|kwanjula|engagement|anniversary/.test(k)) return FavoriteBorderRounded;
  if (/birthday|party|baby/.test(k)) return CakeOutlined;
  if (/corporate|company|conference|business|launch|meeting/.test(k)) return BusinessCenterOutlined;
  if (/graduation|school/.test(k)) return SchoolOutlined;
  if (/church|baptism|funeral|memorial|religious/.test(k)) return ChurchOutlined;
  if (/concert|music|festival/.test(k)) return MusicNoteOutlined;
  return CelebrationOutlined;
}

/**
 * The card's media band: the client's cover photo, or a tinted band with a
 * faint motif for the occasion. A broken image URL falls back to the tint
 * rather than the browser's broken-image icon. Overlays ride in the four
 * corners on top of whichever shows; a light scrim keeps them legible on
 * bright photos.
 */
export default function EventCover({
  coverUrl,
  occasion,
  muted = false,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
}: Props) {
  const [failed, setFailed] = useState(false);
  const photo = coverUrl && !failed ? coverUrl : null;
  const seed = occasion ?? 'event';
  const [from, to] = TINTS[hash(seed) % TINTS.length];
  const Motif = motif(seed);

  return (
    <Box
      sx={{
        position: 'relative',
        aspectRatio: { xs: '16 / 7', sm: '16 / 8' },
        overflow: 'hidden',
        background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
        '[data-mui-color-scheme="dark"] &': {
          background: 'linear-gradient(135deg, #2A2A2A 0%, #202020 100%)',
        },
        filter: muted ? 'grayscale(.85)' : undefined,
        opacity: muted ? 0.85 : 1,
      }}
    >
      {photo ? (
        <Box
          component="img"
          className="dv-cover-img"
          src={photo}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform .4s ease',
          }}
        />
      ) : (
        <Motif
          aria-hidden
          sx={{
            position: 'absolute',
            right: { xs: 16, sm: 20 },
            bottom: { xs: -10, sm: -14 },
            fontSize: { xs: 104, sm: 120 },
            color: 'rgba(26, 19, 32, .10)',
            transform: 'rotate(-12deg)',
            '[data-mui-color-scheme="dark"] &': { color: 'rgba(255,255,255,.06)' },
          }}
        />
      )}

      {photo && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'linear-gradient(to bottom, rgba(0,0,0,.30) 0%, transparent 40%, transparent 60%, rgba(0,0,0,.35) 100%)',
          }}
        />
      )}

      {topLeft && <Corner sx={{ top: 12, left: 12 }}>{topLeft}</Corner>}
      {topRight && <Corner sx={{ top: 10, right: 10 }}>{topRight}</Corner>}
      {bottomLeft && <Corner sx={{ bottom: 12, left: 12, right: 72 }}>{bottomLeft}</Corner>}
      {bottomRight && <Corner sx={{ bottom: 10, right: 10 }}>{bottomRight}</Corner>}
    </Box>
  );
}

/**
 * z-index 2 puts overlays above the card's stretched link. The corner itself
 * lets clicks through (so tapping the date tile still opens the event) and
 * only real controls inside it catch them.
 */
function Corner({ sx, children }: { sx: object; children: ReactNode }) {
  return (
    <Box
      sx={{
        position: 'absolute',
        zIndex: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minWidth: 0,
        pointerEvents: 'none',
        '& button, & a, & label, & [role="button"]': { pointerEvents: 'auto' },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
