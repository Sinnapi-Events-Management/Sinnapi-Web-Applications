import {
  Avatar,
  Box,
  Divider,
  HeroSurface,
  MilestoneStepper,
  PdfDocumentActions,
  Stack,
  StatusChip,
  Typography,
  heroAvatarSx,
  heroDividerSx,
  type MilestoneStep,
  type PdfDocumentState,
  type QuotationPricing,
} from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import { relativeDay } from '@/lib/bookingCopy';
import { requestSnippet } from '@/lib/quoteCopy';
import type { DirectoryProfile, EventRefModel, QuotationDetailModel } from '@/lib/types';

type Props = {
  quotation: QuotationDetailModel;
  client: DirectoryProfile | null;
  event: EventRefModel | null;
  pricing: QuotationPricing;
  pdf: PdfDocumentState;
  progress: MilestoneStep[];
};

/**
 * Who this quote is for, what for, when and where, and how far it has got.
 *
 * Leads with the CLIENT's name (user's choice, 2026-12-20): vendors think in
 * people, as on the dashboard's "Waiting for you" list. The quote code is small
 * under it, beside the PDF actions.
 *
 * Slimmer than before. The price moved to the sticky summary card next to the
 * button that acts on it. The Call button moved to the client card, with the
 * phone number. The stepper, which used to sit inside the "What to do now"
 * card, now sits here and is the same shared `MilestoneStepper` the client's
 * page draws.
 *
 * The PDF actions only appear once a price exists: there is no document to
 * preview for an unpriced request.
 */
export default function QuotationHero({
  quotation: q,
  client,
  event,
  pricing,
  pdf,
  progress,
}: Props) {
  const name = client?.full_name ?? 'Client';
  const what = event?.title?.trim() || requestSnippet(q.request_details, 80);
  const date = q.event_date ?? event?.event_date ?? null;
  const when = relativeDay(date);
  const facts = [
    what,
    date ? `${formatDate(date)}${when ? ` (${when})` : ''}` : null,
    q.event_address,
  ].filter(Boolean);

  return (
    <HeroSurface sx={{ mb: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={2}
        alignItems={{ xs: 'stretch', lg: 'center' }}
        justifyContent="space-between"
        sx={{ position: 'relative', minWidth: 0 }}
      >
        <Stack
          direction="row"
          spacing={{ xs: 1.5, sm: 2 }}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Avatar sx={{ ...heroAvatarSx, width: { xs: 44, sm: 56 }, height: { xs: 44, sm: 56 } }}>
            {name.charAt(0)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography
                component="h1"
                variant="h4"
                fontWeight={700}
                sx={{
                  lineHeight: 1.15,
                  fontSize: { xs: '1.375rem', sm: '1.875rem' },
                  overflowWrap: 'anywhere',
                }}
              >
                {name}
              </Typography>
              <StatusChip status={q.status} domain="quotation" />
            </Stack>
            {facts.length > 0 && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
              >
                {facts.join(' · ')}
              </Typography>
            )}
            {q.reference_no && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Quote code {q.reference_no}
              </Typography>
            )}
          </Box>
        </Stack>
        {pricing.isPriced && (
          <Box sx={{ '& .MuiButton-root': { minHeight: 44 } }}>
            <PdfDocumentActions
              pdf={pdf}
              previewTitle={`Quotation ${q.reference_no ?? ''}`.trim()}
            />
          </Box>
        )}
      </Stack>

      <Divider sx={{ ...heroDividerSx, my: { xs: 2, sm: 2.5 } }} />

      <Box sx={{ position: 'relative', maxWidth: 720 }}>
        <MilestoneStepper steps={progress} ariaLabel="Quote progress" />
      </Box>
    </HeroSurface>
  );
}
