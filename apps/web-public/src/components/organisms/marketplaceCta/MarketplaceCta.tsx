import ClosingCta, {
  BECOME_VENDOR,
  plannerPanel,
  vendorPanel,
} from '@/components/organisms/closingCta';
import type { CtaAction } from '@/components/organisms/closingCta';

type MarketplaceCtaProps = {
  title?: string;
  subtitle?: string;
  /** Planner card's action: the page's cross-sell (events, vendors, sign in). */
  primary?: CtaAction;
  /** Vendor card's action, typically "Become a vendor". */
  secondary?: CtaAction;
};

/**
 * Closing CTA for the marketplace pages (vendors, events, offers and their
 * detail pages): `ClosingCta` with a planner card and a vendor card. Each page
 * passes its own heading and cross-sell; the cards' look and claims are shared.
 */
export default function MarketplaceCta({
  title = 'Ready to bring your event to life?',
  subtitle = 'Discover verified vendors and book with confidence, or join Sinnapi as a provider and grow your business — it all starts here.',
  primary = { label: 'Browse vendors', href: '/vendors' },
  secondary = BECOME_VENDOR,
}: MarketplaceCtaProps) {
  return (
    <ClosingCta
      title={title}
      subtitle={subtitle}
      panels={[plannerPanel(primary), vendorPanel(secondary)]}
    />
  );
}
