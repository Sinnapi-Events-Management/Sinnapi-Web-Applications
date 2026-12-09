import { VENDOR_APPLY_HREF } from '@/lib/vendorApplyDraft';
import NextLink from 'next/link';
import { Link } from '@sinnapi/ui/atoms';
import { Box } from '@sinnapi/ui/atoms';
import ClosingCta, { vendorPanel } from '@/components/organisms/closingCta';
import { APPLY_CLOSING_CTA_ID } from '../../utils/anchors';

/**
 * Closing vendor CTA: a single wide vendor card from the shared closing
 * section. Keeps the Vendor Terms and Escrow Policy notice that must
 * accompany an application.
 */
export default function ApplyCta() {
  // The id lets the phone sticky bar step aside while this card is on screen.
  return (
    <Box id={APPLY_CLOSING_CTA_ID}>
      <ClosingCta
        title="Ready to grow your event business?"
        subtitle="Apply today, enjoy a 30-day free trial, and start reaching clients who are ready to book. It only takes a few minutes to get started."
        panels={[
          {
            ...vendorPanel({ label: 'Start your application', href: VENDOR_APPLY_HREF }),
            secondary: { label: 'View pricing', href: '/pricing' },
            footnote: (
              <>
                By applying you agree to our{' '}
                <Link component={NextLink} href="/vendor-terms">
                  Vendor Terms
                </Link>{' '}
                and{' '}
                <Link component={NextLink} href="/escrow-policy">
                  Escrow Policy
                </Link>
                .
              </>
            ),
          },
        ]}
      />
    </Box>
  );
}
