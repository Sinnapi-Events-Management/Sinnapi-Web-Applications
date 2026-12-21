import type { ReactNode } from 'react';
import { StatusTimeline } from '@sinnapi/ui';
import { RecordTabsPanel } from '@sinnapi/ui/router';
import { FEATURES } from '@sinnapi/utils/constants';
import { formatDateTime } from '@/lib/config';
import type { QuotationTab } from '../../schema';
import { useQuotationTimeline } from '../../hooks/useQuotationTimeline';

type Props = {
  /** Scroll target for "Message vendor". */
  id: string;
  quotationId: string;
  status: string;
  tab: QuotationTab;
  onTabChange: (next: QuotationTab) => void;
  unreadCount: number;
  /** The conversation, rendered by the page so this panel stays layout-only. */
  messages: ReactNode;
};

/**
 * The record under the quote: the status trail and, with messaging on, the
 * conversation with this vendor. The frame is the shared `RecordTabsPanel`
 * (the vendor's page uses it too). This file only supplies the client's trail.
 *
 * The trail is secondary, so `StatusTimeline` reports a failed read in place.
 * On a voided or declined quote it is where the reason given is shown.
 */
export default function QuotationActivityPanel({
  id,
  quotationId,
  status,
  tab,
  onTabChange,
  unreadCount,
  messages,
}: Props) {
  const { steps, isLoading, error } = useQuotationTimeline(quotationId, status);

  return (
    <RecordTabsPanel
      id={id}
      idPrefix="quotation"
      tab={tab}
      onTabChange={onTabChange}
      unreadCount={unreadCount}
      history={
        <StatusTimeline
          domain="quotation"
          steps={steps}
          formatTimestamp={formatDateTime}
          isLoading={isLoading}
          error={error}
        />
      }
      messages={FEATURES.clientVendorMessaging ? messages : undefined}
    />
  );
}
