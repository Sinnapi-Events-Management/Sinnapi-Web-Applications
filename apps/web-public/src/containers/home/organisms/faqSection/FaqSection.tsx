import SharedFaqSection from '@/components/organisms/faqSection';

/**
 * Home FAQ — wires the home copy into the shared FaqSection so the
 * presentation stays consistent with the other pages.
 */
export default function FaqSection() {
  return (
    <SharedFaqSection
      overline="Questions"
      title="Frequently asked"
      subtitle="Everything you need to know about booking and selling on Sinnapi."
    />
  );
}
