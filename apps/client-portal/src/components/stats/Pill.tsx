import type { ReactNode } from 'react';
import { Box } from '@sinnapi/ui';

type Props = { children: ReactNode; dot?: 'success' | 'warning' | 'secondary' | 'error' };

/**
 * A small neutral tag for secondary facts in a KPI cell ("+ USD 784.83",
 * "6 bookings"). The optional dot adds status without colouring the text,
 * so the meaning never rests on colour alone.
 */
export default function Pill({ children, dot }: Props) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1,
        py: 0.25,
        borderRadius: 999,
        bgcolor: 'action.hover',
        color: 'text.secondary',
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: 1.6,
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'lining-nums tabular-nums',
      }}
    >
      {dot && (
        <Box
          component="span"
          sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: `${dot}.main`, flexShrink: 0 }}
        />
      )}
      {children}
    </Box>
  );
}
