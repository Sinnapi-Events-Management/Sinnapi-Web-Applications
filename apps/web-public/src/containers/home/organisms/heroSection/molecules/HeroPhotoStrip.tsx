import Image from 'next/image';
import { Box } from '@sinnapi/ui/atoms';
import { common, withAlpha } from '@sinnapi/ui/tokens';
import Marquee from '@/components/atoms/marquee';
import { HERO_STRIP } from '../data/heroMosaic';
import { DARK, TEAL_INK } from '@/lib/heroStyle';

/**
 * Phones and tablets: the mosaic becomes one slow, drifting row of photo
 * tiles below the trust row, so search stays inside the first screen and the
 * hero still shows real events. Decorative (the photos repeat imagery shown
 * elsewhere), so it is hidden from assistive tech and the images load lazily.
 */
export default function HeroPhotoStrip() {
  return (
    <Box aria-hidden sx={{ display: { xs: 'block', lg: 'none' }, mt: 3, mx: { xs: -2, sm: -3 } }}>
      <Marquee
        speed={50}
        separator={null}
        items={HERO_STRIP.map((image) => (
          <Box
            key={image.alt}
            sx={{
              position: 'relative',
              width: { xs: 124, sm: 156 },
              aspectRatio: '4 / 5',
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: `0 10px 22px ${withAlpha(TEAL_INK, 0.12)}`,
              [DARK]: { boxShadow: `0 10px 22px ${withAlpha(common.black, 0.45)}` },
            }}
          >
            <Image
              src={image.src}
              alt=""
              fill
              placeholder="blur"
              sizes="(min-width: 1200px) 1px, 160px"
              style={{ objectFit: 'cover' }}
            />
          </Box>
        ))}
        sx={{ py: 1.5 }}
      />
    </Box>
  );
}
