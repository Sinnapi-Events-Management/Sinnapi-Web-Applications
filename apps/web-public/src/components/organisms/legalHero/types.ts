import type { LocalImage } from '@/lib/assets';

/**
 * Per-page content for a legal page's header, authored once in each legal
 * page's `data/hero.ts`. The design itself is the shared `PageHero`.
 */
export interface LegalHeroChrome {
  /** One plain-language point shown after the date and jurisdiction ticks. */
  tick: string;
  /** Background photo; each legal page has its own. */
  image: LocalImage;
  /** CSS `object-position` for the photo. */
  imagePosition?: string;
}
