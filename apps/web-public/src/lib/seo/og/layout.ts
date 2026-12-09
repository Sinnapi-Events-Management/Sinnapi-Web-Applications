import { OG_SIZE } from '../config';

/**
 * The card is split: copy on a teal panel at the left, a photograph filling
 * the right. Sinnapi's photos (and most vendor portfolio shots) are portrait;
 * a near-square pane keeps the subject, where a full-width 1.9:1 crop of a
 * portrait image keeps a thin band of whatever happens to be in the middle.
 */
export const OG_TEXT_WIDTH = 640;
export const OG_PHOTO_SIZE = {
  width: OG_SIZE.width - OG_TEXT_WIDTH,
  height: OG_SIZE.height,
} as const;
