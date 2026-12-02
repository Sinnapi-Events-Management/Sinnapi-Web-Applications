import type { StaticImageData } from 'next/image';
import { IMAGES } from '@/lib/assets';
import { unsplash } from '@/lib/images';

export type Occasion = {
  /** `event_types.key` — the token `/events?type=` filters on. */
  type: string;
  title: string;
  blurb: string;
  image: StaticImageData | string;
  alt: string;
};

/**
 * "Plan by occasion" cards. Keys verified against `event_types`
 * (wedding, introduction, company_event, birthday) on 2026-12-02.
 * Local photos where we have them; two Unsplash fallbacks for the rest.
 */
export const OCCASIONS: Occasion[] = [
  {
    type: 'wedding',
    title: 'Weddings',
    blurb: 'Gowns, decor, cakes and the team to pull it off.',
    image: IMAGES.brideGownLace.src,
    alt: IMAGES.brideGownLace.alt,
  },
  {
    type: 'introduction',
    title: 'Introductions',
    blurb: 'Kwanjula and kuhingira — tents, attire, catering, MCs.',
    image: IMAGES.cakeLeopard.src,
    alt: IMAGES.cakeLeopard.alt,
  },
  {
    type: 'company_event',
    title: 'Corporate events',
    blurb: 'Launches, conferences and end-of-year parties.',
    image: unsplash('1519167758481-83f550bb49b3', 900),
    alt: 'Banquet hall set with round tables and gold chairs for a corporate dinner',
  },
  {
    type: 'birthday',
    title: 'Birthdays & parties',
    blurb: 'DJs, sound, cakes and decor for every milestone.',
    image: unsplash('1470225620780-dba8ba36b745', 900),
    alt: 'DJ mixing on a lit deck at a party',
  },
];
