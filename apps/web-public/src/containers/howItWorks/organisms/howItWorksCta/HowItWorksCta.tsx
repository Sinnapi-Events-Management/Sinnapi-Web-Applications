import MarketplaceCta from '@/components/organisms/marketplaceCta';

/**
 * Closing how-it-works CTA. Now that the process is clear, it points clients
 * to browse and vendors to apply: the shared two-card closing section.
 */
export default function HowItWorksCta() {
  return (
    <MarketplaceCta
      title="Ready to bring your event to life?"
      subtitle="Now you know how it works. Discover verified vendors and book with confidence, or join Sinnapi as a provider and grow your business — it all starts here."
      primary={{ label: 'Browse vendors', href: '/vendors' }}
    />
  );
}
