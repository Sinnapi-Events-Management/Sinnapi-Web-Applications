import type { QuotationPricing } from '@sinnapi/ui';
import { StickyActionBar } from '@sinnapi/ui/router';
import { formatMoney } from '@/lib/config';
import type { QuoteNextStep } from '../../utils/quoteNextStep';
import NextStepButton from '../molecules/NextStepButton';

type Props = {
  next: QuoteNextStep;
  pricing: QuotationPricing;
  onPrimary: () => void;
  /** Hidden while the full-screen builder is open; it has its own buttons. */
  hidden: boolean;
};

/**
 * "Your price" and the one main button, always pinned above the vendor bottom
 * nav on a phone (user's choice, 2026-12-20). It replaces the floating button
 * that only appeared once the card's button had scrolled away.
 *
 * The frame is the shared `StickyActionBar`, the same one the client's quote
 * page uses, and it already clears the bottom nav. Withdraw never goes here.
 * No main button means no bar.
 */
export default function QuotationMobileActionBar({ next, pricing, onPrimary, hidden }: Props) {
  if (hidden || !next.primary) return null;

  return (
    <StickyActionBar
      label="Your price"
      value={
        pricing.isPriced && pricing.total > 0
          ? formatMoney(pricing.total, pricing.currency)
          : undefined
      }
    >
      <NextStepButton primary={next.primary} onClick={onPrimary} size="medium" />
    </StickyActionBar>
  );
}
