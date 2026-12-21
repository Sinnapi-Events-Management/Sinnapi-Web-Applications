import DashboardIcon from '@mui/icons-material/Dashboard';
import DynamicFeedIcon from '@mui/icons-material/DynamicFeed';
import SearchIcon from '@mui/icons-material/Search';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import EventNoteIcon from '@mui/icons-material/EventNote';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import CelebrationIcon from '@mui/icons-material/Celebration';
import ChatIcon from '@mui/icons-material/Chat';
import PaymentsIcon from '@mui/icons-material/Payments';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import StarIcon from '@mui/icons-material/Star';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PersonIcon from '@mui/icons-material/Person';
import SettingsIcon from '@mui/icons-material/Settings';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { FEATURES } from '@sinnapi/utils/constants';
import type { PortalNavItem, PortalNavSection } from '@sinnapi/ui/router';

export const APP = {
  name: 'Sinnapi',
  // Shown as the pill beside the wordmark on auth screens, mirroring the admin
  // portal's "Admin" badge.
  tagline: 'Clients',
  publicUrl: import.meta.env.VITE_PUBLIC_URL ?? 'http://localhost:3000',
  /**
   * The vendor portal's origin, when known. Only the payment return page
   * uses it: a subscription checkout that lands here instead of in the
   * vendor portal (a callback URL left at its default) needs somewhere to
   * send the vendor. Unset means the page says what happened and stops.
   */
  vendorPortalUrl: (import.meta.env.VITE_VENDOR_PORTAL_URL as string | undefined) ?? null,
};

/**
 * Where a signed-in client lands when nothing asks for somewhere else: after
 * sign-up, sign-in (unless `returnTo` says otherwise), a password reset, or a
 * press on the logo. The feed since posts phase 4.
 */
export const HOME_PATH = '/posts';

// Nav shape is owned by the shared `PortalShell`, so admin, client and vendor
// configs stay interchangeable. Aliased for readability at the call sites.
export type NavItem = PortalNavItem;
export type NavSection = PortalNavSection;

/**
 * Sidebar groups, mirroring admin's sectioned nav. Ordered by how a client
 * actually moves through the product: find a vendor, plan the event, settle the
 * money, then handle correspondence and account admin.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [
      // First because it is where a client lands after signing in.
      { label: 'Posts', to: '/posts', icon: DynamicFeedIcon },
      { label: 'Dashboard', to: '/dashboard', icon: DashboardIcon },
      { label: 'Discover', to: '/discover', icon: SearchIcon },
      // Beside Discover rather than under Planning: both answer "who should I
      // book", and a client comparing vendors on price is doing the same job as
      // one browsing them — just from the other end.
      { label: 'Offers', to: '/offers', icon: LocalOfferIcon },
    ],
  },
  {
    title: 'Planning',
    items: [
      { label: 'My Events', to: '/my-events', icon: CelebrationIcon },
      { label: 'Bookings', to: '/bookings', icon: EventNoteIcon },
      { label: 'Quotations', to: '/quotations', icon: RequestQuoteIcon },
      { label: 'Reviews', to: '/reviews', icon: StarIcon },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Payments', to: '/payments', icon: PaymentsIcon },
      { label: 'Invoices & Receipts', to: '/invoices', icon: ReceiptLongIcon },
      { label: 'Escrow', to: '/escrow', icon: AccountBalanceIcon },
    ],
  },
  {
    title: FEATURES.clientVendorMessaging ? 'Inbox' : 'Support & alerts',
    items: [
      {
        label: FEATURES.clientVendorMessaging ? 'Messages' : 'Support',
        to: '/messages',
        icon: FEATURES.clientVendorMessaging ? ChatIcon : SupportAgentIcon,
        badgeKey: 'messages',
      },
      {
        label: 'Notifications',
        to: '/notifications',
        icon: NotificationsIcon,
        badgeKey: 'notifications',
      },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Profile', to: '/profile', icon: PersonIcon },
      { label: 'Settings', to: '/settings', icon: SettingsIcon },
    ],
  },
];

export function formatMoney(
  amount: number | null | undefined,
  currency: string | null = 'UGX',
): string {
  if (amount == null) return '—';
  const cur = currency ?? 'UGX';
  try {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: cur,
      // "UGX 910,800", never the locale's "USh" (user's call, 2026-12-20, all
      // apps): the code is what banks, mobile money and our printed documents
      // use, and it matches the shared `formatAmount` in @sinnapi/ui.
      currencyDisplay: 'code',
      maximumFractionDigits: cur === 'UGX' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${cur} ${amount.toLocaleString()}`;
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Date plus wall-clock time, for audit-style trails where the hour matters. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function titleize(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
