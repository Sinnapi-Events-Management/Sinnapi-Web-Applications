import type { VendorSearchCardModel } from '@/lib/types';
import CardRail from '@/components/marketplace/organisms/CardRail';
import MarketplaceCardSkeleton from '@/components/marketplace/atoms/MarketplaceCardSkeleton';
import DiscoverVendorCard from '../molecules/DiscoverVendorCard';
import type { VendorCardActions } from '../../hooks/useVendorCardActions';

type Props = {
  vendors: VendorSearchCardModel[];
  isLoading: boolean;
  actions: VendorCardActions;
};

/**
 * Featured and Sinnapi Partner vendors, as a swipeable row above the grid —
 * shown only on an untouched page (no search, filter or chosen sort). Paid
 * partners lead, highest plan first, as `list_featured_vendors_public` orders
 * them (decided 2026-12-13).
 */
export default function FeaturedRail({ vendors, isLoading, actions }: Props) {
  return (
    <CardRail
      id="discover-featured"
      title="Featured vendors"
      subtitle="Hand-picked and partner vendors on Sinnapi"
      items={vendors}
      isLoading={isLoading}
      getKey={(vendor) => vendor.id}
      skeleton={<MarketplaceCardSkeleton />}
      renderItem={(vendor) => (
        <DiscoverVendorCard
          vendor={vendor}
          saved={actions.isSaved(vendor.id)}
          onToggleSave={actions.toggleSaved}
          onRequestQuote={actions.requestQuote}
        />
      )}
    />
  );
}
