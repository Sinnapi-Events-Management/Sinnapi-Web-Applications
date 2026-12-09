import ApplyHero from './organisms/applyHero';
import VendorBenefits from './organisms/vendorBenefits';
import OnboardingTimeline from './organisms/onboardingTimeline';
import VendorFaq from './organisms/vendorFaq';
import ApplyCta from './organisms/applyCta';
import ApplyStickyBar from './organisms/applyStickyBar';

/**
 * Apply page container. Composes the vendor-onboarding organisms into a
 * conversion funnel: pitch the opportunity → prove the value → show the path →
 * answer objections → close. The application starts in the header itself, and
 * on phones a sticky bar keeps it one tap away in between. Presentation lives in the organisms; this file
 * only sequences them.
 */
export default function ApplyContainer() {
  return (
    <>
      <ApplyHero />
      <VendorBenefits />
      <OnboardingTimeline />
      <VendorFaq />
      <ApplyCta />
      <ApplyStickyBar />
    </>
  );
}
