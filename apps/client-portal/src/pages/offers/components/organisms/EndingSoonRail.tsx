import type { PublicOfferModel } from '@/lib/types';
import CardRail from '@/components/marketplace/organisms/CardRail';
import MarketplaceCardSkeleton from '@/components/marketplace/atoms/MarketplaceCardSkeleton';
import OfferDirectoryCard from '../molecules/OfferDirectoryCard';
import { ENDING_SOON_DAYS } from '../../schema/offers';

type Props = {
  offers: PublicOfferModel[];
  isLoading: boolean;
  isSaved: (vendorId: string) => boolean;
  onToggleSave: (vendorId: string) => void;
  now: number | undefined;
};

/**
 * Offers ending within a week, soonest first — the urgency row above the
 * grid, shown only on an untouched page (like Discover's Featured row).
 */
export default function EndingSoonRail({ offers, isLoading, isSaved, onToggleSave, now }: Props) {
  return (
    <CardRail
      id="offers-ending-soon"
      title="Ending soon"
      subtitle={`Offers that close in the next ${ENDING_SOON_DAYS} days`}
      items={offers}
      isLoading={isLoading}
      getKey={(offer) => offer.discount_id}
      skeleton={<MarketplaceCardSkeleton />}
      renderItem={(offer) => (
        <OfferDirectoryCard
          offer={offer}
          saved={isSaved(offer.vendor_id)}
          onToggleSave={onToggleSave}
          now={now}
        />
      )}
    />
  );
}
