import { Box, Tooltip } from '@sinnapi/ui';
import type { ReviewRow } from '../../schema';

type Tone = 'warning' | 'success' | 'neutral';

/**
 * Where a review stands, as one small tag (replaces the two filled chips,
 * 2026-12-20). The same quiet pill shape the client portal uses: a coloured
 * dot for status, the words for meaning, so it never rests on colour alone.
 *
 * A review clients cannot see says so first, with the reason one hover away;
 * the reply state is beside the point for a review that is not on the profile.
 */
const HIDDEN: Record<string, { label: string; note: string }> = {
  pending: {
    label: 'In moderation',
    note: 'Not on your public profile yet, and not counted in your score, while our team checks it.',
  },
  hidden: {
    label: 'Hidden',
    note: 'Withheld from your public profile, so it is not counted in your score.',
  },
  removed: {
    label: 'Removed',
    note: 'Taken down and not counted in your score. Kept here so your review count adds up.',
  },
};

export default function ReviewStatusPill({ row }: { row: ReviewRow }) {
  const hidden = HIDDEN[row.visibility];
  if (hidden) {
    return (
      // Tooltip needs a child that takes a ref, which `Pill` does not; the span
      // also makes the reason reachable by keyboard.
      <Tooltip title={hidden.note}>
        <Box component="span" tabIndex={0} sx={{ display: 'inline-flex', borderRadius: 999 }}>
          <Pill tone="neutral">{hidden.label}</Pill>
        </Box>
      </Tooltip>
    );
  }
  return row.needsReply ? (
    <Pill tone="warning">To reply</Pill>
  ) : (
    <Pill tone="success">Replied</Pill>
  );
}

function Pill({ tone, children }: { tone: Tone; children: string }) {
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
      }}
    >
      <Box
        component="span"
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          flexShrink: 0,
          bgcolor: tone === 'neutral' ? 'text.disabled' : `${tone}.main`,
        }}
      />
      {children}
    </Box>
  );
}
