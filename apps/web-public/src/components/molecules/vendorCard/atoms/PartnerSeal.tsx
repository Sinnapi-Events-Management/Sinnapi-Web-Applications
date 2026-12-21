import { Box } from '@sinnapi/ui/atoms';
import { GOLD_FILL, goldFillLabel } from '@/lib/sx';

/**
 * The paid partner's mark (2026-12-13): shown on cards and on the profile for
 * vendors holding a current paid plan. Every vendor keeps the blue verified
 * tick; this sits beside it and does not replace it.
 *
 * Clients never see the word "paid": the seal names a relationship ("Sinnapi
 * Partner"), and the profile's trust strip lists the facts behind it. Elite is
 * a filled gold seal, the other plans an outlined one, so the two tiers read
 * apart at card size.
 *
 * Decorative SVG, not an MUI icon, per the web-public custom-icon rule.
 */
export function partnerLabel(planKey: string): string {
  return planKey === 'elite' ? 'Elite Partner' : 'Sinnapi Partner';
}

function SealIcon() {
  // An eight-point rosette with a check: reads as a "seal", not a star rating.
  return (
    <Box
      component="svg"
      viewBox="0 0 16 16"
      aria-hidden
      sx={{ width: 14, height: 14, flexShrink: 0, display: 'block' }}
    >
      <path
        fill="currentColor"
        d="M8 .6l1.7 1.5 2.2-.4.8 2.1 2.1.8-.4 2.2L15.9 8l-1.5 1.7.4 2.2-2.1.8-.8 2.1-2.2-.4L8 15.9l-1.7-1.5-2.2.4-.8-2.1-2.1-.8.4-2.2L.1 8l1.5-1.7-.4-2.2 2.1-.8.8-2.1 2.2.4z"
        opacity=".95"
      />
      <path
        d="M5.2 8.2l1.9 1.9 3.8-3.9"
        fill="none"
        stroke="var(--seal-check, #fff)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Box>
  );
}

export default function PartnerSeal({
  planKey,
  size = 'small',
}: Readonly<{ planKey: string; size?: 'small' | 'medium' }>) {
  const elite = planKey === 'elite';
  const label = partnerLabel(planKey);

  return (
    <Box
      component="span"
      title={`${label}: approved by Sinnapi and a current Sinnapi partner`}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        alignSelf: 'flex-start',
        mt: 0.75,
        px: size === 'medium' ? 1.25 : 1,
        py: size === 'medium' ? 0.5 : 0.25,
        borderRadius: 999,
        border: 1,
        fontSize: size === 'medium' ? 13 : 11.5,
        fontWeight: 700,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        ...(elite
          ? { ...goldFillLabel, '--seal-check': GOLD_FILL }
          : {
              color: GOLD_FILL,
              borderColor: GOLD_FILL,
              bgcolor: 'transparent',
              '--seal-check': '#fff',
              '[data-mui-color-scheme="dark"] &': {
                color: 'secondary.main',
                borderColor: 'secondary.main',
                '--seal-check': 'var(--mui-palette-background-paper)',
              },
            }),
      }}
    >
      <SealIcon />
      {label}
    </Box>
  );
}
