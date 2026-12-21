import { QuotationLineItems, Typography, type QuotationPricing } from '@sinnapi/ui';
import { QuietPanel } from '@sinnapi/ui/router';
import type { QuotationDetailModel, QuotationItemModel } from '@/lib/types';

type Props = {
  quotation: QuotationDetailModel;
  items: QuotationItemModel[];
  pricing: QuotationPricing;
};

/**
 * The quote as sent, read-only. Building and updating happen in the
 * step-by-step builder opened from the "What to do now" card.
 */
export default function QuotationQuoteCard({ quotation, items, pricing }: Props) {
  return (
    <QuietPanel
      title={pricing.isPriced ? 'Your quote' : 'Not priced yet'}
      meta={pricing.isPriced ? `${items.length} item${items.length === 1 ? '' : 's'}` : undefined}
    >
      {pricing.isPriced ? (
        <QuotationLineItems items={items} pricing={pricing} totalLabel="The client pays" />
      ) : (
        <Typography variant="body2" color="text.secondary">
          {['requested', 'draft'].includes(quotation.status)
            ? 'You have not sent a price yet. Tap "Price this request" to send one.'
            : 'This request was closed before a quote was built for it.'}
        </Typography>
      )}
    </QuietPanel>
  );
}
