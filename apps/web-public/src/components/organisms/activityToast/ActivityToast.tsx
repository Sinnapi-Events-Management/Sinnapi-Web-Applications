'use client';

import NextLink from 'next/link';
import { Box, IconButton, Typography } from '@sinnapi/ui/atoms';
import CloseRounded from '@mui/icons-material/CloseRounded';
import StarRounded from '@mui/icons-material/StarRounded';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { STICKY_CTA_OPEN } from '@/lib/stickyCta';
import type { RecentActivity } from '@/lib/types';
import { useActivityToast } from './hooks/useActivityToast';

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "2 hours ago" / "yesterday" / "5 days ago" — coarse on purpose. */
function timeAgo(iso: string): string {
  const hours = Math.round((Date.parse(iso) - Date.now()) / 3_600_000);
  if (hours > -1) return 'just now';
  if (hours > -24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

function Headline({ item }: { item: RecentActivity }) {
  if (item.kind === 'review') {
    return (
      <>
        <Box
          component="span"
          sx={{ display: 'inline-flex', verticalAlign: '-3px', color: 'secondary.main', mr: 0.5 }}
        >
          {Array.from({ length: item.rating ?? 5 }, (_, i) => (
            <StarRounded key={i} sx={{ fontSize: 16 }} />
          ))}
        </Box>
        review · {item.category}
      </>
    );
  }
  return <>New booking · {item.category}</>;
}

/**
 * Bottom-left "recent activity" toast — LAI's social-proof slide-in, built on
 * real anonymised rows only (see `list_recent_activity_public`). Copy never
 * claims a person or a client location: the city shown is the vendor's public
 * base city. Clicking opens that category. Announces politely to screen
 * readers; under reduced motion it fades instead of sliding.
 */
export default function ActivityToast() {
  const { current, open, dismiss, hold, release } = useActivityToast();
  if (!current) return null;

  const where = current.city ? `Vendor in ${current.city}` : 'Verified vendor';

  return (
    <Box
      role="status"
      aria-live="polite"
      onMouseEnter={hold}
      onMouseLeave={release}
      onFocus={hold}
      onBlur={release}
      sx={{
        position: 'fixed',
        zIndex: (t) => t.zIndex.snackbar,
        left: { xs: 12, md: 24 },
        bottom: { xs: 'calc(16px + var(--floating-bottom, 0px))', md: 24 },
        // Phones: stop short of the WhatsApp button in the right corner.
        width: { xs: 'calc(100vw - 96px)', sm: 340 },
        maxWidth: 360,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 1.25,
        pr: 0.5,
        borderRadius: '18px',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        boxShadow: '0 18px 40px rgba(20, 16, 24, 0.18)',
        transform: open ? 'translateX(0)' : 'translateX(calc(-100% - 32px))',
        opacity: open ? 1 : 0,
        visibility: open ? 'visible' : 'hidden',
        transition: open
          ? 'transform .5s cubic-bezier(.16,1,.3,1), opacity .3s ease, visibility 0s'
          : 'transform .35s ease-in, opacity .3s ease, visibility 0s linear .35s',
        '@media (prefers-reduced-motion: reduce)': { transform: 'none' },
        // Never on top of a page's own sticky action bar.
        [STICKY_CTA_OPEN]: { display: 'none' },
      }}
    >
      <Box
        component={NextLink}
        href={`/vendors?category=${encodeURIComponent(current.category_key)}`}
        tabIndex={open ? 0 : -1}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          minWidth: 0,
          flex: 1,
          color: 'inherit',
          textDecoration: 'none',
          borderRadius: '12px',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
        }}
      >
        <Box
          sx={{
            flexShrink: 0,
            width: 48,
            height: 48,
            borderRadius: '14px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'secondary.light',
            '[data-mui-color-scheme="dark"] &': {
              bgcolor: 'action.selected',
              color: 'secondary.main',
            },
          }}
        >
          <CategoryIcon categoryKey={current.category_key} size={32} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25 }}>
            <Headline item={current} />
          </Typography>
          <Typography noWrap sx={{ fontSize: 14, color: 'text.secondary', lineHeight: 1.3 }}>
            {where} · {timeAgo(current.occurred_at)}
          </Typography>
        </Box>
      </Box>
      <IconButton
        size="small"
        aria-label="Hide recent activity"
        onClick={dismiss}
        tabIndex={open ? 0 : -1}
        sx={{ alignSelf: 'flex-start', color: 'text.secondary' }}
      >
        <CloseRounded fontSize="small" />
      </IconButton>
    </Box>
  );
}
