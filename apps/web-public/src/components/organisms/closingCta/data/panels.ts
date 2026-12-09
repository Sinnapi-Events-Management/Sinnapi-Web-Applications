import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import type { CtaAction, CtaPanel } from '../types';

/**
 * Ticks reuse claims the site already makes (vendors header, events hero,
 * apply hero, home VendorBand, pricing). No chat claim: client–vendor
 * messaging is switched off (`FEATURES.clientVendorMessaging`).
 */
export const PLANNER_TICKS = [
  'Verified vendors only',
  'Escrow-protected payments',
  'Free to browse',
];
export const VENDOR_TICKS = [
  '30-day free trial',
  'WhatsApp alerts for new requests',
  'Secure escrow payouts',
];

export const BECOME_VENDOR: CtaAction = { label: 'Become a vendor', href: '/apply' };

/** The client side of the marketplace; the action is the page's cross-sell. */
export function plannerPanel(primary: CtaAction): CtaPanel {
  return {
    Icon: CelebrationOutlined,
    audience: 'For event planners',
    title: 'Plan with people you can trust',
    ticks: PLANNER_TICKS,
    primary,
  };
}

/** The supply side of the marketplace. */
export function vendorPanel(primary: CtaAction = BECOME_VENDOR): CtaPanel {
  return {
    Icon: StorefrontOutlined,
    audience: 'For event businesses',
    title: 'Get booked by clients planning events',
    ticks: VENDOR_TICKS,
    primary,
  };
}
