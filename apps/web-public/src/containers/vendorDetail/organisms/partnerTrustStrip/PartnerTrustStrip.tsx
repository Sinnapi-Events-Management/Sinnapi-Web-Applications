import { Box, Stack, Typography } from '@sinnapi/ui/atoms';
import CheckRounded from '@mui/icons-material/CheckRounded';
import { withAlpha } from '@sinnapi/ui/tokens';
import { GOLD_FILL, warmSurface } from '@/lib/sx';
import PartnerSeal from '@/components/molecules/vendorCard/atoms/PartnerSeal';
import type { VendorPartnerModel } from '@/lib/types';
import { yearsLabel } from '../../utils/vendorMeta';

/**
 * The trust strip on a paid partner's profile (2026-12-13).
 *
 * A seal alone says little. Research on marketplace badges (eBay Top Rated,
 * Airbnb Superhost, Baymard) is consistent: a badge builds trust when its
 * meaning is plain and backed by something checkable. So the seal sits beside
 * the facts that stand behind it, each one true for this vendor:
 *
 *  - approved: every public vendor passed Sinnapi's manual review;
 *  - member since: the approval date;
 *  - years in business: what the vendor declared on their application;
 *  - escrow: true only if the client chooses to pay through Sinnapi Escrow,
 *    so the line says "if", because paying the vendor directly is also allowed.
 */
export default function PartnerTrustStrip({
  partner,
  yearsInOperation,
}: Readonly<{ partner: VendorPartnerModel; yearsInOperation: string | null }>) {
  const since = new Date(partner.member_since).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Kampala',
  });
  const years = yearsLabel(yearsInOperation);

  const facts = [
    'Approved by the Sinnapi team',
    `On Sinnapi since ${since}`,
    years ? `${years} in business` : null,
    'Pay through Sinnapi Escrow and your money is held until your event is done',
  ].filter((f): f is string => Boolean(f));

  return (
    <Box
      component="section"
      aria-label="Why you can trust this vendor"
      sx={{
        ...warmSurface,
        mb: { xs: 2, md: 3 },
        px: { xs: 2, md: 2.5 },
        py: { xs: 1.5, md: 2 },
        borderRadius: 2,
        border: 1,
        borderColor: withAlpha(GOLD_FILL, 0.35),
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={{ xs: 1.25, md: 2.5 }}
        alignItems={{ md: 'center' }}
      >
        <Box sx={{ flexShrink: 0, '& > span': { mt: 0 } }}>
          <PartnerSeal planKey={partner.plan_key} size="medium" />
        </Box>
        <Box
          component="ul"
          sx={{
            m: 0,
            p: 0,
            listStyle: 'none',
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: 2.5,
            rowGap: 0.75,
          }}
        >
          {facts.map((fact) => (
            <Box
              component="li"
              key={fact}
              sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}
            >
              <CheckRounded
                aria-hidden
                sx={{
                  fontSize: 18,
                  mt: '2px',
                  color: GOLD_FILL,
                  '[data-mui-color-scheme="dark"] &': { color: 'secondary.main' },
                }}
              />
              <Typography variant="body2">{fact}</Typography>
            </Box>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}
