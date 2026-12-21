import { formatAmount, type QuotationPricing } from '@sinnapi/ui';
import { StickyActionBar } from '@sinnapi/ui/router';
import type { QuotationNextStep } from '../../hooks/useQuotationNextStep';
import NextStepButton from '../molecules/NextStepButton';

type Props = {
  next: QuotationNextStep;
  pricing: QuotationPricing;
};

/**
 * The total and the one next step, pinned to the bottom of a phone screen
 * (user's choice, 2026-12-20). The frame is the shared `StickyActionBar`, the
 * same one the vendor's quote page uses.
 *
 * Only the primary move goes here. Request changes and Cancel quotation stay
 * in the summary card. No primary (a closed quote, or one waiting on the
 * vendor) means no bar at all: a bar that only repeats the price is clutter.
 */
export default function QuotationMobileActionBar({ next, pricing }: Props) {
  if (next.isLoading || !next.primary) return null;

  return (
    <StickyActionBar
      label="Total"
      value={
        pricing.isPriced && pricing.total > 0
          ? formatAmount(pricing.total, pricing.currency)
          : undefined
      }
    >
      <NextStepButton primary={next.primary} disabled={next.isBusy} size="medium" />
    </StickyActionBar>
  );
}
