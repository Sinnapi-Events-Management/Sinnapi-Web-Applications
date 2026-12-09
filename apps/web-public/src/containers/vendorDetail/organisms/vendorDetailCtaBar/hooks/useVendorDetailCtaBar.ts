'use client';
import { useStickyCtaBar } from '@/hooks/useStickyCtaBar';

/**
 * Whether the vendor profile's fixed action bar should be up: on phones and
 * tablets, whenever the sidebar card's own buttons are off screen. The card
 * sits after the tabs on a phone, so that is from arrival until the reader
 * scrolls down to it; the bar retracts while the card is in view and returns
 * once it has passed. See `useStickyCtaBar` for the shared mechanics.
 */
export function useVendorDetailCtaBar(anchorId: string) {
  return useStickyCtaBar([anchorId]);
}
