import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { aboveBottomNav } from '../organisms/portalShell/constants';

export type StickyActionBarProps = {
  /** Small label over the figure, e.g. "Total" or "Your price". */
  label?: string;
  /** The figure itself, already formatted. Omit to give the button the full width. */
  value?: ReactNode;
  /** The one main button. */
  children: ReactNode;
  /** Height of the spacer left at the end of the page; default 88. */
  space?: number;
};

/**
 * A figure and the page's one main button, pinned to the bottom of a phone
 * screen (below `md` only). Used by both portals' quotation pages
 * (redesign 2026-12-20).
 *
 * Checkout guidance (Stripe) is to keep the final button sticky on mobile with
 * the total beside it, so the action does not scroll away with the summary
 * card while the reader checks the line items.
 *
 * It sits above the portal's bottom tab bar when there is one, via
 * `aboveBottomNav`. When there is none, its own padding clears the iPhone home
 * indicator. That bar's height already includes the safe area, so the padding
 * here only adds the safe area when the bar is absent.
 *
 * Only ever one primary move. Destructive moves (cancel, withdraw) must not go
 * here: a control under the thumb gets tapped by accident.
 *
 * A spacer at the end of the page keeps the last card clear of the bar.
 */
export function StickyActionBar({ label, value, children, space = 88 }: StickyActionBarProps) {
  return (
    <>
      <Box aria-hidden sx={{ display: { xs: 'block', md: 'none' }, height: space }} />
      <Paper
        elevation={0}
        square
        role="region"
        aria-label="Next step"
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: aboveBottomNav(0),
          zIndex: (t) => t.zIndex.appBar - 1,
          borderTop: 1,
          borderColor: 'divider',
          px: 2,
          pt: 1.5,
          // Safe area only when no bottom nav is drawn: the var is 0px then.
          pb: 'calc(12px + max(0px, env(safe-area-inset-bottom) - var(--portal-bottom-nav-height, 0px)))',
          boxShadow: '0 -8px 24px -16px rgba(16, 11, 22, 0.35)',
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          {value != null && (
            <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
              {label && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  {label}
                </Typography>
              )}
              <Typography
                component="div"
                variant="subtitle1"
                fontWeight={700}
                noWrap
                sx={{ lineHeight: 1.2, fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                {value}
              </Typography>
            </Box>
          )}
          <Box sx={{ flex: value != null ? '0 0 auto' : 1, minWidth: 0 }}>{children}</Box>
        </Stack>
      </Paper>
    </>
  );
}
