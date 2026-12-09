import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';

/** How it works page header: the shared `PageHero`. */
export default function HowItWorksHero() {
  return (
    <PageHero
      title="From first idea to final celebration, in a few simple steps"
      ticks={['Find verified vendors', 'Compare quotes', 'Pay safely with escrow']}
      image={IMAGES.ceremonyAisle}
      imagePosition="50% 35%"
    >
      <PageHeroActions
        primary={{ label: 'Browse vendors', href: '/vendors' }}
        secondary={{ label: 'Become a vendor', href: '/apply' }}
      />
    </PageHero>
  );
}
