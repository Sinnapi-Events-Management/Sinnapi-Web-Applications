/**
 * The share card for every static page: the line above the title, the title,
 * and which real Sinnapi photograph sits behind them.
 *
 * Photos are the files in `public/images` (the same ones `lib/assets` serves to
 * the home page), named by what they show so a card can be re-pointed without
 * opening the image. Only keys from this registry can be rendered by the
 * `/og/page/:key` route.
 */
export const OG_PHOTOS = {
  ceremonyLawn: 'deco-1.webp',
  ceremonyAisle: 'deco-2.webp',
  receptionAutumn: 'image-2.webp',
  goldEarrings: 'image7.webp',
  brideGownLace: 'image9.webp',
  gownBeaded: 'image12.webp',
  bridalHeels: 'image15.webp',
  weddingCar: 'image18.webp',
  cakeLeopard: 'image23.webp',
  cakeHut: 'image29.webp',
} as const;

export type OgPhotoKey = keyof typeof OG_PHOTOS;

export type OgPageCard = { eyebrow: string; title: string; photo: OgPhotoKey };

export const OG_PAGES = {
  home: {
    eyebrow: 'Uganda’s event marketplace',
    title: 'Plan your event with trusted, verified vendors',
    photo: 'receptionAutumn',
  },
  vendors: {
    eyebrow: 'Vendor directory',
    title: 'Find verified event vendors',
    photo: 'ceremonyLawn',
  },
  offers: {
    eyebrow: 'Offers & discounts',
    title: 'Live offers from verified event vendors',
    photo: 'cakeLeopard',
  },
  events: {
    eyebrow: 'Events & inspiration',
    title: 'Real events, and events looking for vendors',
    photo: 'ceremonyAisle',
  },
  about: {
    eyebrow: 'About Sinnapi',
    title: 'A trusted marketplace for event services',
    photo: 'cakeHut',
  },
  howItWorks: {
    eyebrow: 'How it works',
    title: 'Discover, compare, book — protected by escrow',
    photo: 'weddingCar',
  },
  pricing: {
    eyebrow: 'Pricing for vendors',
    title: 'Plans that grow your event business',
    photo: 'goldEarrings',
  },
  faq: {
    eyebrow: 'Help centre',
    title: 'Frequently asked questions',
    photo: 'brideGownLace',
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Talk to the Sinnapi team',
    photo: 'bridalHeels',
  },
  apply: {
    eyebrow: 'Become a vendor',
    title: 'List your event business on Sinnapi',
    photo: 'gownBeaded',
  },
  terms: { eyebrow: 'Legal', title: 'Terms of Service', photo: 'ceremonyLawn' },
  privacy: { eyebrow: 'Legal', title: 'Privacy Policy', photo: 'ceremonyLawn' },
  escrowPolicy: { eyebrow: 'Legal', title: 'Escrow Policy', photo: 'ceremonyLawn' },
  vendorTerms: { eyebrow: 'Legal', title: 'Vendor Terms', photo: 'ceremonyLawn' },
  clientTerms: {
    eyebrow: 'Legal',
    title: 'Client & Event Planner Terms',
    photo: 'ceremonyLawn',
  },
} satisfies Record<string, OgPageCard>;

export type OgPageKey = keyof typeof OG_PAGES;

export function isOgPageKey(key: string): key is OgPageKey {
  return Object.prototype.hasOwnProperty.call(OG_PAGES, key);
}
