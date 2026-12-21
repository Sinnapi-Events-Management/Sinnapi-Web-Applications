'use client';
import { Box, Typography } from '@mui/material';
import { CopyButton } from './CopyButton';

export type CopyableCodeProps = {
  /** The code shown and copied, e.g. a booking reference. Null renders "—". */
  value: string | null | undefined;
  /** What it is, for the button's accessible name: "booking code". */
  label: string;
  /**
   * Show at most this many characters, then "…", with the full value on
   * hover. The copy is always the whole value. For long provider ids
   * (a Pesapal tracking id is a 36-character UUID).
   */
  maxChars?: number;
  /** `caption` for a secondary line under another value, e.g. "Sent via". */
  variant?: 'body2' | 'caption';
};

/**
 * A code in a table cell with a one-tap copy beside it: a booking reference to
 * paste into WhatsApp or quote to support.
 *
 * Built for rows that open on click: the copy button's click and Enter/Space
 * are stopped here, so copying never also navigates. On devices with a mouse
 * the icon stays faint until the row is hovered or the button focused, so a
 * column of codes doesn't read as a column of icons; on touch screens it is
 * always fully visible.
 *
 * Used for booking, quote, invoice, receipt, payment and payout references
 * in both portals' lists (added 2026-12-20).
 */
export function CopyableCode({ value, label, maxChars, variant = 'body2' }: CopyableCodeProps) {
  if (!value) return <Typography variant={variant}>—</Typography>;
  const shortened = maxChars != null && value.length > maxChars;

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, whiteSpace: 'nowrap' }}>
      <Typography
        variant={variant}
        color={variant === 'caption' ? 'text.secondary' : undefined}
        title={shortened ? value : undefined}
        sx={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
      >
        {shortened ? `${value.slice(0, maxChars)}…` : value}
      </Typography>
      <Box
        component="span"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        sx={{
          display: 'inline-flex',
          color: 'text.secondary',
          transition: 'opacity 120ms',
          '@media (hover: hover)': {
            opacity: 0.35,
            'tr:hover &, .MuiCard-root:hover &, &:focus-within': { opacity: 1 },
          },
        }}
      >
        <CopyButton value={value} label={`${label} ${value}`} />
      </Box>
    </Box>
  );
}
