import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Card, Link, Stack, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

export type QuietPanelProps = {
  title: string;
  /** Quiet count or context beside the title, e.g. "2" or "Last 12 months · UGX". */
  meta?: ReactNode;
  /** Header-right controls (tabs, currency switch). */
  action?: ReactNode;
  /** A "View all"-style text link in the header. */
  link?: { to: string; label: string };
  children: ReactNode;
  /** Drop the body's side padding, for edge-to-edge lists. */
  flush?: boolean;
  /** Anchor for in-page jumps (e.g. "Message vendor" scrolling to the thread). */
  id?: string;
  sx?: SxProps<Theme>;
};

/**
 * The quiet card (user's choice, 2026-12-20): hairline border, a small title,
 * no accent bar and no icon badge. Hierarchy comes from type and spacing; gold
 * is left for actions and money.
 *
 * Used by the client dashboard and both portals' quotation pages. Moved here
 * from the client portal when the vendor page needed it too (one kit, never
 * forked per portal). The shared `SectionCard` keeps its accent bar on every
 * other page. In the router subpath because the header link is a router link.
 */
export function QuietPanel({
  title,
  meta,
  action,
  link,
  children,
  flush,
  id,
  sx,
}: QuietPanelProps) {
  return (
    <Card
      id={id}
      variant="outlined"
      sx={[
        { borderRadius: 3, overflow: 'hidden', scrollMarginTop: 96 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ px: 2, pt: 1.75, pb: 1, minHeight: 48 }}
      >
        <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }} noWrap>
          {title}
        </Typography>
        {meta != null && (
          <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }}>
            {meta}
          </Typography>
        )}
        <Box sx={{ flex: 1 }} />
        {action}
        {link && (
          <Link
            component={RouterLink}
            to={link.to}
            underline="hover"
            variant="body2"
            sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            {link.label}
          </Link>
        )}
      </Stack>
      <Box sx={{ px: flush ? 0 : 2, pb: flush ? 0.75 : 2 }}>{children}</Box>
    </Card>
  );
}
