import { useCallback, useState } from 'react';
import type { VendorActionDialog } from '@/components/vendor/hooks/useVendorActions';
import { useSavedVendorToggle } from '@/components/marketplace/hooks/useSavedVendorToggle';

/** The vendor a quick "Request quote" was started for. */
export type QuoteTarget = { id: string; name: string };

/**
 * What a Discover card can do without leaving the page: save/unsave (the
 * heart) and start a quotation request. One quote dialog serves the whole
 * grid — the card hands up its vendor and the page opens the same
 * `VendorRequestDialogs` the profile page uses, so the form never forks.
 */
export function useVendorCardActions() {
  const saved = useSavedVendorToggle();
  const [quoteTarget, setQuoteTarget] = useState<QuoteTarget | null>(null);

  const quoteDialog: VendorActionDialog = quoteTarget ? 'quote' : null;

  return {
    ...saved,
    quoteTarget,
    quoteDialog,
    requestQuote: setQuoteTarget,
    closeQuote: useCallback(() => setQuoteTarget(null), []),
  };
}

export type VendorCardActions = ReturnType<typeof useVendorCardActions>;
