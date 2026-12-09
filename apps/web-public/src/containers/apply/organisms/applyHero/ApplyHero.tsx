import PageHero from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import { HERO_TRUST } from './data/heroHighlights';
import QuickStartForm from './QuickStartForm';

/**
 * Become-a-vendor page header: the shared `PageHero`, with the application
 * started right in it (business name + phone) instead of a button to another
 * page — see `QuickStartForm`. Pricing stays one tap away in its caption.
 */
export default function ApplyHero() {
  return (
    <PageHero
      title="Grow your event business with Sinnapi"
      ticks={HERO_TRUST}
      image={IMAGES.cakeLeopard}
      imagePosition="50% 40%"
    >
      <QuickStartForm />
    </PageHero>
  );
}
