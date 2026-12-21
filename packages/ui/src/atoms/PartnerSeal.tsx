'use client';
import { Box, type SxProps, type Theme } from '@mui/material';
import { common, gradientStops } from '../theme/tokens';

/**
 * The paid partner's mark (decided 2026-12-13), for the portals. Every vendor
 * keeps the verified tick; this sits beside it for vendors on a current paid
 * plan. Clients never see the word "paid": the seal names a relationship.
 * Elite is a filled gold seal and the other plans an outlined one, so the two
 * tiers read apart at card size.
 *
 * web-public still has its own copy (`components/molecules/vendorCard/atoms/
 * PartnerSeal.tsx`) with the same label rule; move it onto this one when that
 * app is next touched.
 */
export function partnerLabel(planKey: string): string {
  return planKey === 'elite' ? 'Elite Partner' : 'Sinnapi Partner';
}

const GOLD = gradientStops.goldDark;

function SealIcon() {
  // An eight-point rosette with a check: reads as a "seal", not a star rating.
  return (
    <Box
      component="svg"
      viewBox="0 0 16 16"
      aria-hidden
      sx={{ width: 13, height: 13, flexShrink: 0, display: 'block' }}
    >
      <path
        fill="currentColor"
        d="M8 .6l1.7 1.5 2.2-.4.8 2.1 2.1.8-.4 2.2L15.9 8l-1.5 1.7.4 2.2-2.1.8-.8 2.1-2.2-.4L8 15.9l-1.7-1.5-2.2.4-.8-2.1-2.1-.8.4-2.2L.1 8l1.5-1.7-.4-2.2 2.1-.8.8-2.1 2.2.4z"
      />
      <path
        d="M5.2 8.2l1.9 1.9 3.8-3.9"
        fill="none"
        stroke="var(--seal-check)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Box>
  );
}

export type PartnerSealProps = {
  planKey: string;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
};

export function PartnerSeal({ planKey, size = 'small', sx }: PartnerSealProps) {
  const elite = planKey === 'elite';
  const label = partnerLabel(planKey);

  return (
    <Box
      component="span"
      title={`${label}: approved by Sinnapi and a current Sinnapi partner`}
      sx={[
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          px: size === 'medium' ? 1.25 : 0.875,
          py: size === 'medium' ? 0.5 : 0.25,
          borderRadius: 999,
          border: 1,
          fontSize: size === 'medium' ? 12.5 : 11,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'lining-nums',
        },
        elite
          ? {
              bgcolor: GOLD,
              borderColor: GOLD,
              color: common.white,
              '--seal-check': GOLD,
              '[data-mui-color-scheme="dark"] &': {
                bgcolor: 'secondary.main',
                borderColor: 'secondary.main',
                color: 'secondary.contrastText',
                '--seal-check': 'var(--mui-palette-secondary-main)',
              },
            }
          : {
              bgcolor: 'transparent',
              borderColor: GOLD,
              color: GOLD,
              '--seal-check': common.white,
              '[data-mui-color-scheme="dark"] &': {
                color: 'secondary.main',
                borderColor: 'secondary.main',
                '--seal-check': 'var(--mui-palette-background-paper)',
              },
            },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <SealIcon />
      {label}
    </Box>
  );
}
