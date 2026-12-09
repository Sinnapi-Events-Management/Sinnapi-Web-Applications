'use client';
import NextLink from 'next/link';
import { Button, Paper } from '@sinnapi/ui/atoms';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { common, withAlpha } from '@sinnapi/ui/tokens';
import { useStickyCtaBar } from '@/hooks/useStickyCtaBar';
import { VENDOR_APPLY_HREF } from '@/lib/vendorApplyDraft';
import { APPLY_CLOSING_CTA_ID, APPLY_QUICK_START_ID } from '../../utils/anchors';

const ANCHORS = [APPLY_QUICK_START_ID, APPLY_CLOSING_CTA_ID] as const;

/**
 * "Start your application", pinned to the bottom of a phone screen while the
 * reader is in the middle of /apply (benefits, steps, FAQ), so the action is
 * one tap away wherever they stop reading. It stays down while the header form
 * or the closing card is on screen, which already carry the same action.
 * Hidden from `md` up, where the page is short enough to need no bar.
 *
 * Same frame as the vendor profile's bar (`VendorDetailCtaBar`): opaque, an
 * upward shadow, safe-area padding, out of the tab order while away.
 */
export default function ApplyStickyBar() {
  const open = useStickyCtaBar(ANCHORS);

  return (
    <Paper
      elevation={0}
      square
      role="region"
      aria-label="Start your vendor application"
      sx={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        display: { xs: 'block', md: 'none' },
        zIndex: (theme) => theme.zIndex.appBar,
        borderTop: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        backgroundImage: 'none',
        boxShadow: `0 -4px 20px ${withAlpha(common.black, 0.12)}`,
        px: { xs: 1.5, sm: 2 },
        pt: 1.5,
        pb: 'calc(12px + env(safe-area-inset-bottom))',
        transform: open ? 'none' : 'translateY(110%)',
        visibility: open ? 'visible' : 'hidden',
        transition: 'transform .24s ease, visibility .24s',
      }}
    >
      <Button
        component={NextLink}
        href={VENDOR_APPLY_HREF}
        variant="contained"
        disableElevation
        fullWidth
        endIcon={<ArrowForward />}
        sx={{ minHeight: { xs: 52, sm: 56 }, fontSize: { xs: 18, sm: 20 }, fontWeight: 600 }}
      >
        Start your application
      </Button>
    </Paper>
  );
}
