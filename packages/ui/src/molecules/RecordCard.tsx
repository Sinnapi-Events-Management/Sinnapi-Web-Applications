'use client';
import type { ReactNode } from 'react';
import { Box, Card, CardActionArea, Stack, Typography } from '@mui/material';

export type RecordCardProps = {
  /** Who or what — usually a person's name. */
  title: ReactNode;
  /** The money figure, already formatted. */
  amount?: ReactNode;
  /** Second line: date, reference, method. Kept to one line. */
  meta?: ReactNode;
  /** Status chip, bottom right. */
  chip?: ReactNode;
  /** Optional extra row, e.g. a payment-deadline chip. */
  footer?: ReactNode;
  /** Makes the whole card one tap target. Omit for read-only records. */
  onClick?: () => void;
  /**
   * A strip under the tappable area for controls of its own, e.g. a booking
   * code with a copy button. Rendered OUTSIDE the action area on purpose:
   * that area is a <button>, and a button inside a button is invalid HTML
   * that swallows the inner tap.
   */
  extra?: ReactNode;
};

/**
 * One row of a list, shaped for a phone: name and amount on top, details and
 * status underneath, the whole card tappable. A table with six columns on a
 * 390px screen hides the amount and status off the right edge, which are the
 * two things a vendor opened the list to see.
 */
export function RecordCard({ title, amount, meta, chip, footer, onClick, extra }: RecordCardProps) {
  const body = (
    <Stack spacing={0.75}>
      <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="baseline">
        <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ minWidth: 0 }}>
          {title}
        </Typography>
        {amount != null && (
          <Typography
            variant="subtitle1"
            fontWeight={700}
            sx={{ fontVariantNumeric: 'lining-nums tabular-nums', flexShrink: 0 }}
          >
            {amount}
          </Typography>
        )}
      </Stack>
      {(meta != null || chip != null) && (
        <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="center">
          <Typography
            variant="body2"
            color="text.secondary"
            // Up to three lines, not one: a single truncated line cut dates and
            // references mid-word ("due 6 Nov 20…"). (2026-11-17)
            sx={{
              minWidth: 0,
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflowWrap: 'anywhere',
            }}
          >
            {meta}
          </Typography>
          {chip != null && <Box sx={{ flexShrink: 0 }}>{chip}</Box>}
        </Stack>
      )}
      {/* A flex row so a chip here keeps its own width instead of stretching. */}
      {footer && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{footer}</Box>}
    </Stack>
  );

  return (
    <Card variant="outlined">
      {onClick ? (
        <CardActionArea onClick={onClick} sx={{ p: 1.75 }}>
          {body}
        </CardActionArea>
      ) : (
        <Box sx={{ p: 1.75 }}>{body}</Box>
      )}
      {extra != null && (
        <Box
          sx={{
            px: 1.75,
            py: 0.25,
            borderTop: 1,
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            minHeight: 44,
          }}
        >
          {extra}
        </Box>
      )}
    </Card>
  );
}
