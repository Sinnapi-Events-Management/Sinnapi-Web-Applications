import type { ReactNode } from 'react';
import { Box, CopyableCode, Typography } from '@sinnapi/ui';
import { QuietPanel } from '@sinnapi/ui/router';
import { formatDate, formatDateTime } from '@/lib/config';
import type { EventRefModel, QuotationDetailModel } from '@/lib/types';

type Props = {
  quotation: QuotationDetailModel;
  event: EventRefModel | null;
};

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="dt"
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mb: 0.25 }}
      >
        {label}
      </Typography>
      <Typography
        component="dd"
        variant="body2"
        sx={{ m: 0, fontWeight: 500, overflowWrap: 'anywhere' }}
      >
        {children}
      </Typography>
    </Box>
  );
}

/**
 * The quote as a record: its code, when it was asked for and sent, and the
 * event. Rows that only exist at a given stage (a sent date, a revision above
 * v1) appear only then.
 *
 * A grid of label-over-value cells, matching the client's page: it fills a
 * desktop column and falls back to two cells a row on a phone. Deduplicated
 * against the rest of the page. The client and their phone are in the client
 * card, the price and valid-until date are on the summary, and the event date
 * and address are in the hero.
 */
export default function QuotationFactsCard({ quotation: q, event }: Props) {
  return (
    <QuietPanel title="Details">
      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          // Auto-fit: the column's width depends on the sidebar, not just the window.
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          columnGap: 3,
          rowGap: 2,
        }}
      >
        <Fact label="Quote code">
          <CopyableCode value={q.reference_no} label="quote code" />
        </Fact>
        <Fact label="Requested">{formatDateTime(q.created_at)}</Fact>
        {q.sent_at && <Fact label="Price sent">{formatDateTime(q.sent_at)}</Fact>}
        {event?.title && (
          <Fact label="Event">
            {event.event_date ? `${event.title} · ${formatDate(event.event_date)}` : event.title}
          </Fact>
        )}
        {/* Version 1 is every quote's starting point and says nothing. */}
        {(q.version_no ?? 1) > 1 && <Fact label="Revision">v{q.version_no}</Fact>}
      </Box>
    </QuietPanel>
  );
}
