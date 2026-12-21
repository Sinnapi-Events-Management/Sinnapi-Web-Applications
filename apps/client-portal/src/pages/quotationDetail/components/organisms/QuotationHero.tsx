import { Link as RouterLink } from 'react-router-dom';
import {
  Avatar,
  Box,
  Divider,
  Stack,
  Typography,
  Link,
  StatusChip,
  HeroSurface,
  heroAvatarSx,
  heroDividerSx,
  PdfDocumentActions,
  MilestoneStepper,
} from '@sinnapi/ui';
import type { MilestoneStep, PdfDocumentState } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { EventRefModel, QuotationDetailModel, VendorRefModel } from '@/lib/types';

type Props = {
  quotation: QuotationDetailModel;
  vendor: VendorRefModel | null;
  event: EventRefModel | null;
  pdf: PdfDocumentState;
  progress: MilestoneStep[];
};

/**
 * Which quote this is, and where it stands.
 *
 * Slimmer than before on purpose. The old hero also carried a facts strip
 * (total, valid until, event, sent date) that the Overview tab then repeated
 * row for row. The money now lives in the summary card beside the quote, and
 * the other facts in the details panel. What stays here identifies the quote
 * (logo, reference, status, who it is from, which event) and shows progress,
 * which until now was only in the last tab.
 *
 * The vendor name links to their profile when we have a slug. The PDF actions
 * keep the top-right slot: getting a copy to share is the hero's job, not the
 * summary's.
 */
export default function QuotationHero({ quotation: q, vendor, event, pdf, progress }: Props) {
  const name = vendor?.business_name ?? 'Vendor';
  const context = [event?.title, q.sent_at ? `Sent ${formatDate(q.sent_at)}` : null].filter(
    Boolean,
  );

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
          {/* The business logo, whole: a white rounded tile with the image
              contained, so a wide wordmark is not cropped to a circle. */}
          <Avatar
            src={vendor?.primary_image_url ?? undefined}
            alt={vendor?.primary_image_url ? `${name} logo` : undefined}
            variant="rounded"
            sx={{
              ...heroAvatarSx,
              width: { xs: 44, sm: 56 },
              height: { xs: 44, sm: 56 },
              flexShrink: 0,
              ...(vendor?.primary_image_url
                ? { bgcolor: '#FFFFFF', '& img': { objectFit: 'contain', p: 0.5 } }
                : {}),
            }}
          >
            {name.charAt(0)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography
                component="h1"
                variant="h4"
                fontWeight={700}
                sx={{ lineHeight: 1.15, fontSize: { xs: '1.375rem', sm: '1.875rem' } }}
              >
                Quote {q.reference_no}
              </Typography>
              <StatusChip status={q.status} domain="quotation" />
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
            >
              {vendor?.slug ? (
                <Link
                  component={RouterLink}
                  to={`/discover/vendors/${vendor.slug}`}
                  color="text.primary"
                  underline="hover"
                  sx={{ fontWeight: 600 }}
                >
                  {name}
                </Link>
              ) : (
                <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  {name}
                </Box>
              )}
              {context.length > 0 && ` · ${context.join(' · ')}`}
            </Typography>
          </Box>
        </Stack>
        <PdfDocumentActions pdf={pdf} previewTitle={`Quotation ${q.reference_no ?? ''}`.trim()} />
      </Stack>

      <Divider sx={{ ...heroDividerSx, my: { xs: 2, sm: 2.5 } }} />

      <Box sx={{ position: 'relative', maxWidth: 720 }}>
        <MilestoneStepper steps={progress} ariaLabel="Quote progress" />
      </Box>
    </HeroSurface>
  );
}
