import SharedFaqSection from '@/components/organisms/faqSection';

/**
 * Pricing FAQs — the shared FaqSection opening on the vendor tab, where the
 * billing questions live. The "talk to our team" route is the section's help
 * card, so the intro doesn't repeat it.
 */
export default function PricingFaq() {
  return (
    <SharedFaqSection
      overline="Pricing questions"
      title="Everything you need to know"
      subtitle="Still weighing it up? Read the details below before you commit."
      defaultAudience="vendors"
    />
  );
}
