import DashboardIcon from '@mui/icons-material/Dashboard';
import DynamicFeedIcon from '@mui/icons-material/DynamicFeed';
import EventNoteIcon from '@mui/icons-material/EventNote';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DesignServicesIcon from '@mui/icons-material/DesignServices';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import CelebrationIcon from '@mui/icons-material/Celebration';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import PaymentsIcon from '@mui/icons-material/Payments';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import StarIcon from '@mui/icons-material/Star';
import InsightsIcon from '@mui/icons-material/Insights';
import ChatIcon from '@mui/icons-material/Chat';
import NotificationsIcon from '@mui/icons-material/Notifications';
import StorefrontIcon from '@mui/icons-material/Storefront';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import SettingsIcon from '@mui/icons-material/Settings';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { FEATURES } from '@sinnapi/utils/constants';
import type { PortalBottomNavItem, PortalNavItem, PortalNavSection } from '@sinnapi/ui/router';

export const APP = {
  name: 'Sinnapi',
  tagline: 'Vendor',
  publicUrl: import.meta.env.VITE_PUBLIC_URL ?? 'http://localhost:3000',
  /**
   * The client portal's origin, when known. A shared post links there, since
   * the people a vendor shares with are mostly clients. Unset means the link
   * points at this portal.
   */
  clientPortalUrl: (import.meta.env.VITE_CLIENT_PORTAL_URL as string | undefined) ?? null,
};

// Nav shape is owned by the shared `PortalShell`, so admin, client and vendor
// configs stay interchangeable. Aliased for readability at the call sites.
export type NavItem = PortalNavItem;
export type NavSection = PortalNavSection;

/**
 * The gallery, and the gallery with its uploader already open.
 *
 * Named here because three surfaces link to it — the sidebar, the dashboard card
 * and the setup wizard — and the path changed once already, from `/portfolio`.
 * `?add=1` is read by `usePortfolio`, which opens the upload dialog and then
 * strips the parameter.
 */
export const MEDIA_PATH = '/photos';
export const ADD_MEDIA_PATH = `${MEDIA_PATH}?add=1`;

/**
 * One wording for the upload action, everywhere it appears — the dashboard
 * toolbar, the floating button on a phone, the Overview card and the wizard.
 * A vendor who learned the gold button as "Add photos or videos" should not
 * have to recognise "Upload media" as the same thing two screens later.
 */
export const ADD_MEDIA_LABEL = 'Add photos or videos';

/**
 * "Escrow" stays as the word — it is the term Sinnapi's terms and the escrow
 * policy use — but it is explained, in these words, everywhere it is a label.
 */
export const ESCROW_EXPLAINER =
  'Escrow is your client’s payment, kept safe by Sinnapi until the job is done. ' +
  'Any agreed advance is sent to you before the event; the rest is sent to your bank ' +
  'account after the client confirms you delivered.';

/** Invoices own their receipts' pages too, so both light the same nav item. */
const INVOICES_ITEM: NavItem = {
  label: 'Invoices & Receipts',
  to: '/invoices',
  icon: ReceiptLongIcon,
  matches: ['/receipts'],
};

/**
 * Sidebar groups, mirroring admin's sectioned nav.
 *
 * "Quick Links" comes first and is pinned open: these five pages are daily
 * work, yet they used to sit inside groups that start closed, so vendors did
 * not know they existed. Each lives only here — a second copy lower down would
 * make the list longer to scan without making anything easier to find.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Quick Links',
    pinned: true,
    items: [
      { label: 'Bookings', to: '/bookings', icon: EventNoteIcon },
      { label: 'Quotations', to: '/quotations', icon: RequestQuoteIcon },
      INVOICES_ITEM,
      // "Photos & Videos", not "Portfolio": our vendors read "portfolio" as a
      // document to attach, not as their own gallery, so the page they most need
      // went unopened. The label is the one WhatsApp uses for the same thing.
      { label: 'Photos & Videos', to: MEDIA_PATH, icon: PhotoLibraryIcon },
      { label: 'Offers', to: '/offers', icon: LocalOfferIcon },
    ],
  },
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: DashboardIcon },
      { label: 'Posts', to: '/posts', icon: DynamicFeedIcon },
      { label: 'Calendar', to: '/calendar', icon: CalendarMonthIcon },
    ],
  },
  {
    title: 'Listing',
    items: [
      { label: 'Services & prices', to: '/services', icon: DesignServicesIcon },
      { label: 'Events looking for vendors', to: '/public-events', icon: CelebrationIcon },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Escrow', to: '/escrow', icon: AccountBalanceIcon },
      { label: 'Money paid to you', to: '/payouts', icon: PaymentsIcon },
    ],
  },
  {
    title: 'Growth',
    items: [
      { label: 'Reviews', to: '/reviews', icon: StarIcon },
      { label: 'Analytics', to: '/analytics', icon: InsightsIcon },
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
      // "Profile", not "Business Profile": the page now carries the vendor's own
      // name and photo alongside the listing, so the narrower label would send
      // someone looking for their own details to Settings, where they no longer are.
      { label: 'Profile', to: '/profile', icon: StorefrontIcon },
      { label: 'Subscription', to: '/subscription', icon: WorkspacePremiumIcon },
      { label: 'Settings', to: '/settings', icon: SettingsIcon },
    ],
  },
];

/**
 * The phone bottom bar: four everyday pages in thumb reach, one short word
 * each, plus the shell's own "More" tab for the full menu. Bookings is not
 * here by choice — it sits first in Quick Links, one tap behind "More".
 * Posts took Photos' place (posts phase 5): five tabs plus More is too tight
 * on a small phone, and Photos is first-tier in Quick Links.
 */
export const BOTTOM_NAV: PortalBottomNavItem[] = [
  { label: 'Home', to: '/dashboard', icon: DashboardIcon },
  { label: 'Quotes', to: '/quotations', icon: RequestQuoteIcon },
  { label: 'Posts', to: '/posts', icon: DynamicFeedIcon },
  { label: 'Invoices', to: '/invoices', icon: ReceiptLongIcon, matches: ['/receipts'] },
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
      // "UGX 10,600,000", not the locale's "USh": the code is what banks,
      // mobile money and our own printed invoices and receipts use, and one
      // notation everywhere stops a vendor wondering if two figures differ.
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

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/**
 * Short relative timestamp ("2 hr ago") for activity feeds and freshness
 * captions, where an absolute date is noise. Falls back to "Just now" under a
 * minute. Mirrors the admin portal's helper so a timestamp reads the same in
 * both consoles.
 */
export function formatRelative(value: string | null | undefined): string {
  if (!value) return '—';
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' });
  for (const [unit, secondsPerUnit] of RELATIVE_UNITS) {
    if (seconds >= secondsPerUnit) return rtf.format(-Math.floor(seconds / secondsPerUnit), unit);
  }
  return 'Just now';
}
