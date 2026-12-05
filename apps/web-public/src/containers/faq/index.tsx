import FaqSection from '@/components/organisms/faqSection';

/**
 * /faq — the shared FAQ section as the whole page, so this page and the FAQ
 * bands on home, how-it-works, contact and pricing can never disagree. The
 * section's title is the page's single h1.
 */
export default function FaqContainer() {
  return (
    <FaqSection
      overline="FAQ"
      title="Frequently asked questions"
      titleComponent="h1"
      subtitle="Everything you need to know about booking and selling on Sinnapi."
    />
  );
}
