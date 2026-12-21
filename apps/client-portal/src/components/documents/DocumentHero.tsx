import type { ReactNode } from 'react';
import { Avatar, Box, HeroSurface, Stack, Typography, heroAvatarSx } from '@sinnapi/ui';

type Props = {
  /** "Invoice" or "Receipt". */
  kind: string;
  documentNo: string | null;
  vendorName: string;
  logoUrl?: string | null;
  /** The status chip, the only status on the screen outside the paper. */
  status: ReactNode;
  /** Short facts after the vendor's name, e.g. the "For" line and the issue date. */
  context: (string | null | undefined)[];
};

/**
 * The slim header of the client's invoice and receipt pages (redesign
 * 2026-12-20): which document, from whom, and its status. Money and actions are
 * not here; they live in the summary card beside the paper.
 */
export default function DocumentHero({
  kind,
  documentNo,
  vendorName,
  logoUrl,
  status,
  context,
}: Props) {
  const facts = context.filter(Boolean);
  return (
    <HeroSurface sx={{ mb: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        spacing={{ xs: 1.5, sm: 2 }}
        alignItems="center"
        sx={{ position: 'relative', minWidth: 0 }}
      >
        {/* The logo whole, on a white tile: a wide wordmark is not cropped. */}
        <Avatar
          src={logoUrl ?? undefined}
          alt={logoUrl ? `${vendorName} logo` : undefined}
          variant="rounded"
          sx={{
            ...heroAvatarSx,
            width: { xs: 44, sm: 56 },
            height: { xs: 44, sm: 56 },
            flexShrink: 0,
            ...(logoUrl ? { bgcolor: '#FFFFFF', '& img': { objectFit: 'contain', p: 0.5 } } : {}),
          }}
        >
          {vendorName.charAt(0)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography
              component="h1"
              variant="h4"
              fontWeight={700}
              sx={{
                lineHeight: 1.15,
                fontSize: { xs: '1.25rem', sm: '1.75rem' },
                fontVariantNumeric: 'lining-nums tabular-nums',
                overflowWrap: 'anywhere',
              }}
            >
              {kind} {documentNo ?? ''}
            </Typography>
            {status}
          </Stack>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
          >
            <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
              {vendorName}
            </Box>
            {facts.length > 0 && ` · ${facts.join(' · ')}`}
          </Typography>
        </Box>
      </Stack>
    </HeroSurface>
  );
}
