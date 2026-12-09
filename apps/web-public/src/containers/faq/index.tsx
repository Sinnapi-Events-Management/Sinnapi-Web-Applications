import FaqSection from '@/components/organisms/faqSection';
import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';

/**
 * /faq — the shared `PageHero` (the page's h1), then the shared FAQ section, so
 * this page and the FAQ bands on home, how-it-works, contact and pricing can
 * never disagree.
 */
export default function FaqContainer() {
  return (
    <>
      <PageHero
        title="Frequently asked questions"
        ticks={['For clients and vendors', 'Plain answers', 'Still stuck? We reply within a day']}
        image={IMAGES.brideGownLace}
        imagePosition="50% 25%"
      >
        <PageHeroActions primary={{ label: 'Contact us', href: '/contact' }} />
      </PageHero>
      <FaqSection
        overline="Browse by topic"
        title="Questions and answers"
        subtitle="Everything you need to know about booking and selling on Sinnapi."
      />
    </>
  );
}
