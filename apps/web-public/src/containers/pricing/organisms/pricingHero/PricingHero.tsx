import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import { VENDOR_APPLY_HREF } from '@/lib/vendorApplyDraft';

/** Pricing page header: the shared `PageHero`. */
export default function PricingHero() {
  return (
    <PageHero
      title="Simple plans that grow your business"
      ticks={['30-day free trial', 'No setup fees', 'Cancel anytime']}
      image={IMAGES.goldEarrings}
      imagePosition="50% 40%"
    >
      <PageHeroActions
        primary={{ label: 'Start free trial', href: VENDOR_APPLY_HREF }}
        secondary={{ label: 'Compare plans', href: '#plans' }}
      />
    </PageHero>
  );
}
