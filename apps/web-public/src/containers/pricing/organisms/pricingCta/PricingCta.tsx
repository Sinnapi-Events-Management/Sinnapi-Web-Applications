import ClosingCta, { vendorPanel } from '@/components/organisms/closingCta';
import { VENDOR_APPLY_HREF } from '@/lib/vendorApplyDraft';

/**
 * Closing pricing CTA: one goal (start the trial), so a single wide vendor
 * card from the shared closing section.
 */
export default function PricingCta() {
  return (
    <ClosingCta
      title="Ready to grow your business?"
      subtitle="Apply today, get verified, and start your 30-day free trial. Reach more clients, showcase your work, and take bookings — all from one trusted home for event vendors."
      panels={[
        {
          ...vendorPanel({ label: 'Start free trial', href: VENDOR_APPLY_HREF }),
          secondary: { label: 'Talk to sales', href: '/contact' },
        },
      ]}
    />
  );
}
