import MarketplaceCta from '@/components/organisms/marketplaceCta';

/**
 * Join the Sinnapi family: the About page's closing CTA, speaking to both
 * sides of the marketplace through the shared two-card closing section.
 */
export default function JoinFamily() {
  return (
    <MarketplaceCta
      title="Join the Sinnapi family"
      subtitle="Whether you're planning a wedding, a birthday, an end-of-year party, an awards ceremony, a burial, or you're a talented vendor looking to grow — Sinnapi is here to support you. Join thousands of satisfied clients and vendors creating unforgettable events."
      primary={{ label: 'Browse vendors', href: '/vendors' }}
    />
  );
}
