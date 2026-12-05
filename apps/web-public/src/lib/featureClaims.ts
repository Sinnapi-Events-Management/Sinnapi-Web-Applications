import { FEATURES } from '@sinnapi/utils/constants';
import type { PlanFeatureModel, PricingPlanModel } from './types';

/**
 * Plan data in the database still sells features the product has switched
 * off. Client–vendor messaging is off as of 2026-12-02, but every plan's
 * bullets (`pricing_plans.features`, admin-edited free text) say "Direct
 * messaging" and `plan_features` carries a `direct_messaging` flag.
 *
 * The rows are left alone, because they describe what each plan includes once
 * the switch is back on. They are filtered here, where the public site reads
 * them, so the cards, the comparison table and llms.txt all agree. Flip
 * `FEATURES.clientVendorMessaging` and the claims return with no data change.
 */

/** `plan_features` key for the messaging capability. */
const MESSAGING_FEATURE_KEY = 'direct_messaging';

/**
 * Card bullets are free text, so match the wording rather than a key. Covers
 * the seeded "Direct messaging" and the vendor portal's "Chat with clients"
 * phrasing, in case an admin copies it across.
 */
const MESSAGING_BULLET =
  /\b(direct messaging|messag(e|es|ing) (with )?clients|chat with clients)\b/i;

const messagingOff = !FEATURES.clientVendorMessaging;

/** Plan card bullets, minus any that promise a switched-off feature. */
export function withLiveBullets(plan: PricingPlanModel): PricingPlanModel {
  if (!messagingOff) return plan;
  return { ...plan, features: plan.features.filter((f) => !MESSAGING_BULLET.test(f)) };
}

/** Comparison-matrix rows, minus switched-off capabilities. */
export function isLiveFeature(row: PlanFeatureModel): boolean {
  return !(messagingOff && row.feature_key === MESSAGING_FEATURE_KEY);
}
