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
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
  },
  twitter: { card: 'summary_large_image', title: SITE.name, description: SITE.description },
  robots: { index: true, follow: true },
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
