import ArrowForward from '@mui/icons-material/ArrowForward';
import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import { HERO_TRUST } from './data/heroHighlights';

// The primary CTA sends a prospective vendor straight into the in-app
// application form (kept on web-public — no portal redirect until login).
const APPLY_HREF = '/apply/register';

/** Become-a-vendor page header: the shared `PageHero`. */
export default function ApplyHero() {
  return (
    <PageHero
      title="Grow your event business with Sinnapi"
      ticks={HERO_TRUST}
      image={IMAGES.cakeLeopard}
      imagePosition="50% 40%"
    >
      <PageHeroActions
        primary={{ label: 'Start your application', href: APPLY_HREF, endIcon: <ArrowForward /> }}
        secondary={{ label: 'View pricing', href: '/pricing' }}
      />
    </PageHero>
  );
}
