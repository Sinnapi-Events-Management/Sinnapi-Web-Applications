import { FEATURES } from '@sinnapi/utils/constants';
import ClosingCta, { plannerPanel } from '@/components/organisms/closingCta';

/**
 * Home's closing CTA: one goal (sign up), so a single wide planner card from
 * the shared closing section. "Chat" follows the messaging flag, like every
 * other public chat claim.
 */
export default function FinalCta() {
  return (
    <ClosingCta
      title="Ready to plan your event?"
      subtitle={`Create a free account to ${FEATURES.clientVendorMessaging ? 'chat, ' : ''}request quotes, and book with confidence.`}
      panels={[plannerPanel({ label: 'Get started', href: '/sign-up' })]}
    />
  );
}
