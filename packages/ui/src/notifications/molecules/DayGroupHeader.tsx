'use client';
import { Box, Typography } from '@mui/material';

export type DayGroupHeaderProps = {
  label: string;
  count: number;
};

/**
 * Sticky day band inside the framed feed — "TODAY · 3" — so the reader always
 * knows which day they are scrolling through once a section runs past a screen.
 *
 * A full-width band on the canvas colour rather than a label with a rule: it
 * sits between hairline rows, and a second line drawn inside it read as an
 * extra row. Opaque on purpose, because rows scroll underneath it.
 */
export function DayGroupHeader({ label, count }: DayGroupHeaderProps) {
  return (
    <Box
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1,
        display: 'flex',
        alignItems: 'baseline',
        gap: 1,
        px: 2,
        py: 0.75,
        bgcolor: 'background.default',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography
        component="h3"
        variant="overline"
        color="text.secondary"
        sx={{ lineHeight: 1.6, letterSpacing: '0.6px', fontWeight: 600, whiteSpace: 'nowrap' }}
      >
        {label}
      </Typography>
      <Typography variant="caption" color="text.disabled" aria-label={`${count} notifications`}>
        {count}
      </Typography>
    </Box>
  );
}
