import type { ReactNode } from 'react';
import { Box, Typography } from '@sinnapi/ui';

type Props = { label: string; children: ReactNode };

/**
 * One label/value line of a details rail: label left, value right, a hairline
 * under every line but the last. Render inside `<Box component="dl">` so the
 * pairs read as a description list to a screen reader. Shared by the Payments
 * and Escrow detail modals.
 */
export default function FactRow({ label, children }: Props) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Typography component="dt" variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        component="dd"
        variant="body2"
        fontWeight={600}
        sx={{ m: 0, minWidth: 0, textAlign: 'right', overflowWrap: 'anywhere' }}
      >
        {children}
      </Typography>
    </Box>
  );
}
