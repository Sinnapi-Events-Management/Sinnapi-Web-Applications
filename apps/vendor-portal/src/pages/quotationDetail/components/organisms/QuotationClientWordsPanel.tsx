import { Box, Typography } from '@sinnapi/ui';
import { QuietPanel } from '@sinnapi/ui/router';
import type { QuotationFeedback } from '@sinnapi/ui';

type Props = {
  clientName: string;
  requestDetails: string | null;
  /** The client's latest live note (changes asked, why they declined). */
  feedback: QuotationFeedback | null;
};

function Quote({ label, text }: { label: string; text: string }) {
  return (
    <Box
      sx={{
        p: 1.75,
        borderRadius: 2,
        bgcolor: 'action.hover',
        borderLeft: 3,
        borderColor: 'divider',
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {text}
      </Typography>
    </Box>
  );
}

/**
 * What the client said, in their own words, at the top of the main column.
 *
 * The old "What to do now" card quoted either the request or the latest note,
 * and only at certain stages. With that card folded into the summary
 * (2026-12-20), the words come here, where there is room for prose. The note
 * leads when there is one ("Changes asked: …"), because it is what the vendor
 * is answering. The original request follows, since it is what the price was
 * built against.
 *
 * Draws nothing when the client wrote nothing.
 */
export default function QuotationClientWordsPanel({ clientName, requestDetails, feedback }: Props) {
  const note = feedback?.reason?.trim() || null;
  if (!note && !requestDetails) return null;

  return (
    <QuietPanel title={`From ${clientName}`}>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {note && <Quote label={`${clientName} said`} text={note} />}
        {requestDetails && <Quote label="What they asked for" text={requestDetails} />}
      </Box>
    </QuietPanel>
  );
}
