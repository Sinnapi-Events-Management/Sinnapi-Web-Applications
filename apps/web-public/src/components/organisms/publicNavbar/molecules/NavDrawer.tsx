'use client';
import NextLink from 'next/link';
import Image from 'next/image';
import { Box, Button, IconButton, Stack, Typography, Divider } from '@sinnapi/ui/atoms';
import { Drawer } from '@sinnapi/ui/organisms';
import { useColorScheme } from '@sinnapi/ui/theme';
import CloseRounded from '@mui/icons-material/CloseRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import EventOutlined from '@mui/icons-material/EventOutlined';
import RouteOutlined from '@mui/icons-material/RouteOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import MailOutlineRounded from '@mui/icons-material/MailOutlineRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import BusinessCenterOutlined from '@mui/icons-material/BusinessCenterOutlined';
import type { SvgIconComponent } from '@mui/icons-material';
import SocialLinks from '@/components/molecules/socialLinks';
import { PRIMARY_NAV, SITE } from '@/lib/config/site';
import { isActiveHref } from '@/lib/nav';
import { openSiteSearch } from '@/lib/searchEvents';
import NavContactLinks from '../atoms/NavContactLinks';

/** Icon per primary-nav href; unknown items fall back to the info icon. */
const NAV_ICONS: Record<string, SvgIconComponent> = {
  '/vendors': StorefrontOutlined,
  '/offers': LocalOfferOutlined,
  '/events': EventOutlined,
  '/how-it-works': RouteOutlined,
  '/pricing': PaymentsOutlined,
  '/about': InfoOutlined,
  '/contact': MailOutlineRounded,
};

type NavDrawerProps = {
  open: boolean;
  onClose: () => void;
  pathname: string;
};

/**
 * Phone/tablet menu. Brand header with a close button, a search entry that
 * opens the site-wide palette, icon rows with a clear "you are here" state,
 * then the two account doors as real buttons (the old drawer listed them as
 * plain rows, indistinguishable from navigation), the vendor door, and
 * contact details at the foot. Full-width on phones.
 */
export default function NavDrawer({ open, onClose, pathname }: NavDrawerProps) {
  const { mode } = useColorScheme();
  const logoSrc = mode === 'dark' ? '/logo-light.png' : '/logo.png';
  const applyActive = isActiveHref(pathname, '/apply');

  const row = (href: string, label: string, Icon: SvgIconComponent, active: boolean) => (
    <Box
      key={href}
      component={NextLink}
      href={href}
      onClick={onClose}
      aria-current={active ? 'page' : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.75,
        minHeight: 52,
        px: 1.5,
        borderRadius: '14px',
        textDecoration: 'none',
        color: active ? 'primary.main' : 'text.primary',
        bgcolor: active ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.1)' : 'transparent',
        fontWeight: active ? 700 : 500,
        fontSize: 19,
        transition: 'background-color .2s ease',
        '&:hover': { bgcolor: 'action.hover' },
        '[data-mui-color-scheme="dark"] &': { color: active ? 'primary.light' : 'text.primary' },
      }}
    >
      <Icon sx={{ fontSize: 22, color: active ? 'inherit' : 'text.secondary' }} />
      <Box component="span" sx={{ flex: 1 }}>
        {label}
      </Box>
      <ChevronRightRounded sx={{ fontSize: 20, color: 'text.disabled' }} />
    </Box>
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 380 }, bgcolor: 'background.default' } }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100%',
          p: 2,
          pb: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Box
            component={NextLink}
            href="/"
            onClick={onClose}
            aria-label={SITE.name}
            sx={{ display: 'inline-flex' }}
          >
            <Image
              src={logoSrc}
              alt={SITE.name}
              width={626}
              height={399}
              style={{ height: 36, width: 'auto' }}
            />
          </Box>
          <IconButton
            aria-label="Close menu"
            onClick={onClose}
            sx={{ border: 1, borderColor: 'divider' }}
          >
            <CloseRounded />
          </IconButton>
        </Stack>

        <Box
          component="button"
          type="button"
          onClick={() => {
            onClose();
            openSiteSearch();
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            width: '100%',
            minHeight: 52,
            px: 2,
            mb: 2,
            border: 1,
            borderColor: 'divider',
            borderRadius: 999,
            bgcolor: 'background.paper',
            color: 'text.secondary',
            font: 'inherit',
            fontSize: 17,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <SearchRounded sx={{ color: 'primary.main' }} />
          Search vendors, services, events…
        </Box>

        <Stack component="nav" aria-label="Site" spacing={0.25}>
          {PRIMARY_NAV.map((item) =>
            row(
              item.href,
              item.label,
              NAV_ICONS[item.href] ?? InfoOutlined,
              isActiveHref(pathname, item.href),
            ),
          )}
          {row('/apply', 'Become a vendor', BusinessCenterOutlined, applyActive)}
        </Stack>

        <Stack spacing={1.25} sx={{ mt: 3 }}>
          <Button
            component={NextLink}
            href="/sign-up"
            onClick={onClose}
            variant="contained"
            size="large"
            fullWidth
          >
            Get started
          </Button>
          <Button
            component={NextLink}
            href="/sign-in"
            onClick={onClose}
            variant="outlined"
            color="primary"
            size="large"
            fullWidth
          >
            Sign in
          </Button>
        </Stack>

        <Box sx={{ flex: 1 }} />
        <Divider sx={{ my: 3 }} />
        <Typography
          sx={{
            fontSize: 13,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'text.secondary',
            mb: 1.5,
          }}
        >
          Talk to us
        </Typography>
        <Box sx={{ '& .MuiStack-root': { flexWrap: 'wrap', rowGap: 1 } }}>
          <NavContactLinks />
        </Box>
        <SocialLinks spacing={0.5} sx={{ mt: 1.5, ml: -1 }} />
      </Box>
    </Drawer>
  );
}
