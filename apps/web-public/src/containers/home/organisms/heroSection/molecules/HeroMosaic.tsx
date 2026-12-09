import Image from 'next/image';
import { Box } from '@sinnapi/ui/atoms';
import Verified from '@mui/icons-material/Verified';
import LockRounded from '@mui/icons-material/LockRounded';
import { common, withAlpha } from '@sinnapi/ui/tokens';
import type { LocalImage } from '@/lib/assets';
import HeroFactCard from '../atoms/HeroFactCard';
import { HERO_MOSAIC_COLUMNS } from '../data/heroMosaic';
import { DARK, TEAL_INK, enter, rise } from '@/lib/heroStyle';

/** Seconds for one full loop of a column: slow enough to read as ambient. */
const LOOP_SECONDS = [64, 76];
const MOSAIC_HEIGHT = 620;

/** Soft fade at the top and bottom edges, so tiles drift in and out of view. */
const EDGE_FADE = 'linear-gradient(180deg, transparent 0%, #000 12%, #000 88%, transparent 100%)';

function Tile({ image, index, eager }: { image: LocalImage; index: number; eager: boolean }) {
  return (
    <Box
      sx={{
        position: 'relative',
        flexShrink: 0,
        // Alternate tall and square tiles so the two columns never line up.
        aspectRatio: index % 2 === 0 ? '4 / 5' : '1 / 1',
        borderRadius: '24px',
        overflow: 'hidden',
        boxShadow: `0 14px 30px ${withAlpha(TEAL_INK, 0.12)}`,
        [DARK]: { boxShadow: `0 14px 30px ${withAlpha(common.black, 0.45)}` },
      }}
    >
      <Image
        src={image.src}
        alt=""
        fill
        priority={eager}
        placeholder="blur"
        sizes="(min-width: 1200px) 220px, 1px"
        style={{ objectFit: 'cover' }}
      />
    </Box>
  );
}

/**
 * Large-screen photo mosaic: two columns of event photos drifting slowly in
 * opposite directions, with two floating fact cards. Each column holds its
 * photos twice and slides by -50%, so the loop is seamless (same technique as
 * the Marquee atom, vertical). Pure CSS, no client JS. Pauses on hover;
 * under reduced motion the columns stand still. Decorative repetition of
 * imagery, so the photos carry empty alt text and the column copies are
 * hidden from assistive tech; the fact cards stay readable.
 */
export default function HeroMosaic() {
  return (
    <Box
      sx={{
        display: { xs: 'none', lg: 'block' },
        position: 'relative',
        height: MOSAIC_HEIGHT,
        ...rise(120),
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 2,
          height: '100%',
          overflow: 'hidden',
          maskImage: EDGE_FADE,
          WebkitMaskImage: EDGE_FADE,
          '&:hover .mosaic-track': { animationPlayState: 'paused' },
        }}
      >
        {HERO_MOSAIC_COLUMNS.map((column, c) => (
          // Stagger the second column down, so tiles interlock instead of
          // sitting in rows.
          <Box key={c} sx={{ mt: c === 1 ? -10 : 0 }}>
            <Box
              className="mosaic-track"
              sx={{
                display: 'flex',
                flexDirection: 'column',
                animation: `sinnapi-drift-y ${LOOP_SECONDS[c]}s linear infinite`,
                animationDirection: c === 1 ? 'reverse' : 'normal',
              }}
            >
              {[0, 1].map((copy) => (
                <Box key={copy} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pb: 2 }}>
                  {column.map((image, i) => (
                    <Tile
                      key={`${copy}-${image.alt}`}
                      image={image}
                      index={i + c}
                      eager={copy === 0 && i === 0}
                    />
                  ))}
                </Box>
              ))}
            </Box>
          </Box>
        ))}
      </Box>

      <HeroFactCard
        icon={<Verified />}
        title="Verified vendors"
        detail="Business & portfolio checked"
        sx={{ top: '16%', left: -40, ...enter(700) }}
      />
      <HeroFactCard
        icon={<LockRounded />}
        title="Escrow-protected"
        detail="Paid out once you confirm delivery"
        floatDelay={2.5}
        sx={{ bottom: '14%', right: -24, ...enter(900) }}
      />
    </Box>
  );
}
