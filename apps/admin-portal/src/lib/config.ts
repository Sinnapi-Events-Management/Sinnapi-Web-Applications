import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import StorefrontIcon from '@mui/icons-material/Storefront';
import EventNoteIcon from '@mui/icons-material/EventNote';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import CelebrationIcon from '@mui/icons-material/Celebration';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import PaymentsIcon from '@mui/icons-material/Payments';
import ReplayIcon from '@mui/icons-material/Replay';
import GavelIcon from '@mui/icons-material/Gavel';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import RuleIcon from '@mui/icons-material/Rule';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import PriceChangeIcon from '@mui/icons-material/PriceChange';
import PeopleIcon from '@mui/icons-material/People';
import Groups2Icon from '@mui/icons-material/Groups2';
import BadgeIcon from '@mui/icons-material/Badge';
import SecurityIcon from '@mui/icons-material/Security';
import LockPersonIcon from '@mui/icons-material/LockPerson';
import StarIcon from '@mui/icons-material/Star';
import InsightsIcon from '@mui/icons-material/Insights';
import HistoryIcon from '@mui/icons-material/History';
import ManageSearchIcon from '@mui/icons-material/ManageSearchOutlined';
import SettingsIcon from '@mui/icons-material/Settings';
import PolicyIcon from '@mui/icons-material/Policy';
import CategoryIcon from '@mui/icons-material/Category';
import PublicIcon from '@mui/icons-material/Public';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import ChatIcon from '@mui/icons-material/Chat';
import NotificationsIcon from '@mui/icons-material/Notifications';
import CampaignIcon from '@mui/icons-material/Campaign';
import ContactMailIcon from '@mui/icons-material/ContactMail';
import DynamicFeedIcon from '@mui/icons-material/DynamicFeed';
import type { PortalNavItem, PortalNavSection } from '@sinnapi/ui/router';

export const APP = { name: 'Sinnapi', tagline: 'Admin' };

// Nav shape is owned by the shared `PortalShell`, so admin, client and vendor
// configs stay interchangeable. Aliased for readability at the call sites.
export type NavItem = PortalNavItem;
export type NavSection = PortalNavSection;

// `perm` undefined = visible to any admin. Otherwise gated by permission key.
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: DashboardIcon },
      {
        label: 'Applications',
        to: '/applications',
        icon: AssignmentTurnedInIcon,
        perm: 'vendor.review',
      },
      { label: 'Vendors', to: '/vendors', icon: StorefrontIcon, perm: 'vendor.manage' },
      { label: 'Bookings', to: '/bookings', icon: EventNoteIcon, perm: 'bookings.read' },
      // Directly beneath Bookings, because it is a slice of them rather than a
      // separate domain — and above Quotations, because a vendor's held date
      // going unpaid is more urgent than a quote nobody has answered.
      {
        label: 'Awaiting payment',
        to: '/bookings-awaiting-payment',
        icon: HourglassBottomIcon,
        perm: 'booking.payment.chase',
      },
      { label: 'Quotations', to: '/quotations', icon: RequestQuoteIcon, perm: 'quotations.read' },
      { label: 'Events', to: '/events', icon: CelebrationIcon, perm: 'events.manage' },
      // Last in Operations, because it is the only item here that is patrolled
      // rather than worked: the other queues have rows waiting on a decision,
      // this one is a shelf an operator scans for a claim that should not be on
      // the site.
      { label: 'Offers', to: '/offers', icon: LocalOfferIcon, perm: 'offers.moderate' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Escrow', to: '/escrow', icon: AccountBalanceIcon, perm: 'escrow.read' },
      { label: 'Payouts', to: '/payouts', icon: PaymentsIcon, perm: 'payout.approve' },
      { label: 'Refunds', to: '/refunds', icon: ReplayIcon, perm: 'refund.approve' },
      { label: 'Disputes', to: '/disputes', icon: GavelIcon, perm: 'dispute.manage' },
      { label: 'Payments', to: '/payments', icon: ReceiptLongIcon, perm: 'payments.read' },
      { label: 'Ledger', to: '/ledger', icon: MenuBookIcon, perm: 'finance.read' },
      {
        label: 'Reconciliation',
        to: '/reconciliation',
        icon: RuleIcon,
        perm: 'finance.reconcile',
      },
      {
        label: 'Subscriptions',
        to: '/subscriptions',
        icon: WorkspacePremiumIcon,
        perm: 'subscriptions.manage',
      },
      { label: 'Pricing Plans', to: '/pricing-plans', icon: PriceChangeIcon, perm: 'plans.manage' },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Users', to: '/users', icon: PeopleIcon, perm: 'users.read' },
      { label: 'Clients', to: '/clients', icon: Groups2Icon, perm: 'users.read' },
      // The vendor ACCOUNT, not the listing — Operations → Vendors owns the
      // shopfront. Labelled "Vendor Accounts" rather than "Vendors" precisely
      // because the two are easy to confuse: a sidebar with the same word twice
      // would reproduce, in the navigation, the ambiguity this page exists to
      // resolve. Gated on `users.read` like its two siblings above, since what
      // it exposes is a person's account and the three People lists should be
      // grantable as one thing.
      {
        label: 'Vendor Accounts',
        to: '/vendor-accounts',
        icon: BadgeIcon,
        perm: 'users.read',
      },
      { label: 'Roles & Permissions', to: '/rbac', icon: SecurityIcon, perm: 'roles.manage' },
      // Its own permission rather than `users.read`: the page exposes device and
      // location history, which is a narrower thing to be trusted with than the
      // rest of the People section.
      {
        label: 'Blocked Accounts',
        to: '/blocked-accounts',
        icon: LockPersonIcon,
        perm: 'security.access.read',
      },
    ],
  },
  {
    title: 'Content & Moderation',
    items: [
      // The badge counts what is waiting: held and hidden posts and comments.
      {
        label: 'Posts',
        to: '/posts',
        icon: DynamicFeedIcon,
        perm: 'posts.moderate',
        badgeKey: 'posts',
      },
      { label: 'Reviews', to: '/reviews-moderation', icon: StarIcon, perm: 'moderation.manage' },
      // { label: 'Messaging', to: '/messaging', icon: ForumIcon, perm: 'moderation.manage' },
      // {
      //   label: 'Notification Templates',
      //   to: '/notification-templates',
      //   icon: MarkEmailReadIcon,
      //   perm: 'settings.manage',
      // },
    ],
  },
  // Its own section rather than an entry under Content & Moderation: those
  // pages act on things customers wrote, this one sends things to customers.
  // They are opposite directions of travel and are granted separately.
  {
    title: 'Marketing',
    items: [
      { label: 'Newsletters', to: '/newsletters', icon: CampaignIcon, perm: 'marketing.manage' },
      {
        label: 'Subscribers',
        to: '/newsletters/subscribers',
        icon: ContactMailIcon,
        perm: 'marketing.manage',
      },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Reports', to: '/reports', icon: InsightsIcon },
      // Ungated, unlike its neighbours: it reveals a record's name and a link,
      // never its contents, and it is the first thing a support agent reaches
      // for when a caller starts by reading out a reference.
      { label: 'ID Lookup', to: '/lookup', icon: ManageSearchIcon },
      { label: 'Audit Log', to: '/audit', icon: HistoryIcon, perm: 'audit.read' },
      { label: 'Settings', to: '/settings', icon: SettingsIcon, perm: 'settings.manage' },
      { label: 'Retention', to: '/retention', icon: PolicyIcon, perm: 'compliance.manage' },
      {
        label: 'Erasure Requests',
        to: '/erasure',
        icon: DeleteSweepIcon,
        perm: 'compliance.manage',
      },
    ],
  },
  {
    title: 'Inbox',
    items: [
      { label: 'Messages', to: '/messages', icon: ChatIcon, badgeKey: 'messages' },
      {
        label: 'Notifications',
        to: '/notifications',
        icon: NotificationsIcon,
        badgeKey: 'notifications',
      },
    ],
  },
  {
    title: 'Config',
    items: [
      {
        label: 'Service Categories',
        to: '/service-categories',
        icon: CategoryIcon,
        perm: 'settings.manage',
      },
      {
        label: 'Service Regions',
        to: '/service-regions',
        icon: PublicIcon,
        perm: 'settings.manage',
      },
      {
        label: 'Event Types',
        to: '/event-types',
        icon: CelebrationIcon,
        perm: 'settings.manage',
      },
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

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/**
 * Short relative timestamp ("2 hr ago") for activity feeds and inbox rows,
 * where an absolute date is noise. Falls back to "Just now" under a minute.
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

/** Initials for an avatar, e.g. "Bella Events" → "BE". Max two letters. */
export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
}

export function titleize(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
