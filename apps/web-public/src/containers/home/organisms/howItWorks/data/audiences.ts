import type { ElementType } from 'react';
import TravelExploreOutlined from '@mui/icons-material/TravelExploreOutlined';
import RequestQuoteOutlined from '@mui/icons-material/RequestQuoteOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import VerifiedOutlined from '@mui/icons-material/VerifiedOutlined';
import RocketLaunchOutlined from '@mui/icons-material/RocketLaunchOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import { FEATURES } from '@sinnapi/utils/constants';

export type Step = { Icon: ElementType; title: string; body: string };

export type Audience = {
  /** Stable key: radio id, panel id. */
  id: 'clients' | 'vendors';
  /** Switch label, written the way the visitor would describe themselves. */
  label: string;
  /** Panel heading for assistive tech (and for the no-`:has()` fallback). */
  heading: string;
  steps: Step[];
  cta: { label: string; href: string };
};

/**
 * Every line here must be true today. "Chat" follows the shared messaging
 * switch (client–vendor messaging is off as of 2026-12-02), and the vendor
 * application is a short six-field form — ID, portfolio and payout details
 * are collected later in the vendor portal, so the copy doesn't promise
 * "documents" up front.
 */
export const AUDIENCES: Audience[] = [
  {
    id: 'clients',
    label: 'Planning an event',
    heading: 'For clients & planners',
    steps: [
      {
        Icon: TravelExploreOutlined,
        title: 'Discover',
        body: 'Search verified vendors by category, region, and budget.',
      },
      {
        Icon: RequestQuoteOutlined,
        title: 'Compare',
        body: 'Request quotations and compare them side by side.',
      },
      {
        Icon: LockOutlined,
        title: 'Book securely',
        body: 'Pay directly or through Sinnapi Escrow for peace of mind.',
      },
      {
        Icon: CelebrationOutlined,
        title: 'Celebrate',
        body: FEATURES.clientVendorMessaging
          ? 'Chat, track bookings, and review vendors after your event.'
          : 'Track your bookings in one place and review vendors after your event.',
      },
    ],
    cta: { label: 'Find vendors', href: '/vendors' },
  },
  {
    id: 'vendors',
    label: "I'm a vendor",
    heading: 'For vendors',
    steps: [
      {
        Icon: AssignmentOutlined,
        title: 'Apply',
        body: 'Send a short application with your business and contact details.',
      },
      {
        Icon: VerifiedOutlined,
        title: 'Get verified',
        body: 'Pass due diligence and sign the vendor MOU.',
      },
      {
        Icon: RocketLaunchOutlined,
        title: 'Go live',
        body: 'Enjoy a 30-day free trial, then choose a subscription plan.',
      },
      {
        Icon: TrendingUpOutlined,
        title: 'Grow',
        body: 'Receive bookings, manage payouts, and build your reputation.',
      },
    ],
    cta: { label: 'Become a vendor', href: '/apply' },
  },
];
