import { IMAGES, type LocalImage } from '@/lib/assets';

/**
 * Photos in the hero mosaic. Two columns on large screens, drifting in
 * opposite directions; phones show `HERO_STRIP` as a single drifting row.
 *
 * All bundled photos are weddings today. To show the range of occasions
 * (introductions, birthdays, company events), add the new images to
 * `lib/assets.ts` and list them here: the layout needs no change, only keep
 * the two columns roughly the same length so their loops feel even.
 */
export const HERO_MOSAIC_COLUMNS: LocalImage[][] = [
  [
    IMAGES.ceremonyAisle,
    IMAGES.cakeHut,
    IMAGES.brideGownLace,
    IMAGES.weddingCar,
    IMAGES.goldEarrings,
  ],
  [
    IMAGES.receptionAutumn,
    IMAGES.gownBeaded,
    IMAGES.cakeLeopard,
    IMAGES.ceremonyLawn,
    IMAGES.bridalHeels,
  ],
];

/** Phone strip: a shorter set, so a small screen downloads less. */
export const HERO_STRIP: LocalImage[] = [
  IMAGES.ceremonyAisle,
  IMAGES.cakeHut,
  IMAGES.receptionAutumn,
  IMAGES.gownBeaded,
  IMAGES.weddingCar,
  IMAGES.cakeLeopard,
];
