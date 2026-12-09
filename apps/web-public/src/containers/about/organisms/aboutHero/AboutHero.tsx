import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';

/** About page header: the shared `PageHero`. */
export default function AboutHero() {
  return (
    <PageHero
      title="A trusted home for authentic event service providers"
      ticks={['Verified vendors only', 'Built in Uganda', 'Clients and vendors in one place']}
      image={IMAGES.cakeHut}
      imagePosition="50% 35%"
    >
      <PageHeroActions
        primary={{ label: 'Browse vendors', href: '/vendors' }}
        secondary={{ label: 'Become a vendor', href: '/apply' }}
      />
    </PageHero>
  );
}
