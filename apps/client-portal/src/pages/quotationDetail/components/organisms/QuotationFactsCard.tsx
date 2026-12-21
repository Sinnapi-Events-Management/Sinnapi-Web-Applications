import type { ReactNode } from 'react';
import { Box, CopyableCode, Typography } from '@sinnapi/ui';
import { formatDate, formatDateTime } from '@/lib/config';
import { one } from '@/lib/rel';
import { QuietPanel } from '@sinnapi/ui/router';
import type { EventRefModel, QuotationDetailModel } from '@/lib/types';

type Props = {
  quotation: QuotationDetailModel;
  event: EventRefModel | null;
};

function Fact({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <Box sx={{ minWidth: 0, ...(wide && { gridColumn: '1 / -1' }) }}>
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
 * The quote as a record: when it was asked for and sent, and the event it is
 * for. Rows that only exist at a given stage (a sent date, a revision above v1)
 * appear only then.
 *
 * A grid of label-over-value cells rather than a list of label-left /
 * value-right rows. In the old 7/12 column the rows left a wide empty gutter
 * between label and value (the screenshot that started this redesign). A grid
 * fills the width on desktop and falls back to one column on a phone.
 *
 * Deduplicated against the rest of the page: the vendor and their phone are in
 * the vendor card, the valid-until date is on the summary, and the total is in
 * the summary. Only what is said nowhere else stays here.
 *
 * "Your request" (the client's own words, read back) spans the full width
 * under the grid, because it is prose.
 */
export default function QuotationFactsCard({ quotation: q, event }: Props) {
  const eventType = one<{ id: string; name: string }>(q.event_types);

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
        <Fact label="Reference">
          <CopyableCode value={q.reference_no} label="quote reference" />
        </Fact>
        <Fact label="Requested">{formatDateTime(q.created_at)}</Fact>
        {q.sent_at && <Fact label="Sent">{formatDateTime(q.sent_at)}</Fact>}

        {/* What the client told the vendor when asking. On a package order these
            are the whole agreement besides the price, so they are read back
            here: "did I give them the right address?" */}
        {q.event_date && (
          <Fact label="Event date">
            {formatDate(q.event_date)}
            {eventType?.name ? ` · ${eventType.name}` : ''}
          </Fact>
        )}
        {event?.title && (
          <Fact label="Event">
            {event.event_date ? `${event.title} · ${formatDate(event.event_date)}` : event.title}
          </Fact>
        )}
        {/* Version 1 is every quote's starting point and says nothing. */}
        {(q.version_no ?? 1) > 1 && <Fact label="Revision">v{q.version_no}</Fact>}
        {q.event_address && (
          <Fact label="Event address" wide>
            {q.event_address}
          </Fact>
        )}
      </Box>

      {q.request_details && (
        <Box
          sx={{
            mt: 2.5,
            p: 1.75,
            borderRadius: 2,
            bgcolor: 'action.hover',
            borderLeft: 3,
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
            Your request
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {q.request_details}
          </Typography>
        </Box>
      )}
    </QuietPanel>
  );
}
