import type { Metadata, Viewport } from 'next';
import { Box } from '@sinnapi/ui/atoms';
import { ColorSchemeScript } from '@sinnapi/ui/theme';
import Providers from './providers';
import PublicNavbar from '@/components/organisms/publicNavbar';
import PublicFooter from '@/components/organisms/publicFooter';
import WhatsAppFab from '@/components/atoms/whatsAppFab';
import ActivityToast from '@/components/organisms/activityToast';
import BottomNav from '@/components/organisms/bottomNav';
import { COLOR_MODE_STORAGE_KEY, SITE } from '@/lib/config/site';
import { fontVariables } from '@/lib/fonts';
import { RevealRuntime } from '@/lib/motion';
import { IS_INDEXABLE, OG_SIZE, TWITTER_HANDLE } from '@/lib/seo/config';
import JsonLd from '@/lib/seo/JsonLd';
import { ogImagePath } from '@/lib/seo/metadata';
import { siteGraph } from '@/lib/seo/schema';
import './globals.css';

const DEFAULT_OG_IMAGE = {
  url: ogImagePath({ kind: 'page', key: 'home' }),
  ...OG_SIZE,
  alt: `${SITE.name} — ${SITE.tagline}`,
  type: 'image/jpeg',
};

/**
 * Site-wide defaults. Pages build their own complete Open Graph and Twitter
 * objects through `pageMetadata` (Next merges those shallowly), so these only
 * apply to routes that set none — error pages, not-found.
 *
 * `robots` is the deployment-level switch: anything that is not the canonical
 * production origin is noindex (see `IS_INDEXABLE`). On production, the
 * `max-*` directives let Google show a large image preview and full snippets,
 * which is also what Discover and AI Overviews draw from.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  category: 'Event planning',
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
  alternates: {
    types: { 'text/plain': [{ url: '/llms.txt', title: 'Sinnapi for AI assistants (llms.txt)' }] },
  },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: 'en_US',
    title: SITE.name,
    description: SITE.description,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    site: TWITTER_HANDLE,
    title: SITE.name,
    description: SITE.description,
    images: [{ url: DEFAULT_OG_IMAGE.url, alt: DEFAULT_OG_IMAGE.alt }],
  },
  robots: IS_INDEXABLE
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      }
    : { index: false, follow: false, googleBot: { index: false, follow: false } },
  // Ownership tokens for Google Search Console and Bing Webmaster Tools. Each
  // tag is only emitted when its variable is set.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  formatDetection: { telephone: false, email: false, address: false },
};

// viewport-fit=cover exposes env(safe-area-inset-*) so the bottom nav and
// floating buttons clear the iPhone home indicator.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07504D',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        {/* Applies the persisted color scheme before paint — must stay first in <body>. */}
        <ColorSchemeScript modeStorageKey={COLOR_MODE_STORAGE_KEY} />
        {/* Organization + WebSite: the entities every page's structured data refers to. */}
        <JsonLd data={siteGraph()} />
        <Providers>
          <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
            <PublicNavbar />
            <Box component="main" sx={{ flex: 1 }}>
              {children}
            </Box>
            <PublicFooter />
          </Box>
          <WhatsAppFab />
          <ActivityToast />
          <BottomNav />
        </Providers>
        {/* Reveal-on-scroll runtime — must stay the last child of <body>. */}
        <RevealRuntime />
      </body>
    </html>
  );
}
