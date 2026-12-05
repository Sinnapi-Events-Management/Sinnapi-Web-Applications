import SharedFaqSection from '@/components/organisms/faqSection';

/**
 * Contact FAQs — uses the shared FaqSection for visual consistency with the home
 * page. The section's help card points at this page's own form, so the intro
 * carries no "still stuck?" link of its own.
 */
export default function ContactFaq() {
  return (
    <SharedFaqSection
      overline="Before you write"
      title="Quick answers"
      subtitle="A few things people often ask."
      helpAction={{ href: '#message', label: 'Send us a message' }}
    />
  );
}
