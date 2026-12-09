import SharedFaqSection from '@/components/organisms/faqSection';

/**
 * How-it-works FAQs — reuses the shared FaqSection for visual consistency with
 * the other pages. Its help card is the "get in touch" route, so the intro
 * doesn't repeat it.
 */
export default function HowItWorksFaq() {
  return (
    <SharedFaqSection
      overline="Good to know"
      title="Frequently asked questions"
      subtitle="Everything you need to understand how Sinnapi works — for clients and vendors alike."
    />
  );
}
