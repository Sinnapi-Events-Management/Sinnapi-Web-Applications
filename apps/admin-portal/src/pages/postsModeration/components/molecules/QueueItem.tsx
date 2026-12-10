import { Box, ButtonBase, Typography } from '@mui/material';
import { HELD_REASON_LABEL, reportReasonLabel, shortTime } from '@sinnapi/ui/posts';
import type { QueuedPost } from '../../schema';
import ModerationStatusChip from './ModerationStatusChip';

/** Why a post is in the queue, in a few words: the check that held it, or what reporters said. */
export function whyQueued(row: Pick<QueuedPost, 'held_reasons' | 'reports'>): string | null {
  const open = row.reports.filter((r) => r.status === 'open');
  if (open.length > 0) {
    const reasons = [...new Set(open.map((r) => reportReasonLabel(r.reason)))];
    return `Reports: ${reasons.join(', ')}`;
  }
  if (row.held_reasons.length > 0) {
    return row.held_reasons.map((r) => HELD_REASON_LABEL[r] ?? r).join(', ');
  }
  return null;
}

export default function QueueItem({
  row,
  selected,
  onSelect,
}: {
  row: QueuedPost;
  selected: boolean;
  onSelect: () => void;
}) {
  const p = row.post;
  const why = whyQueued(row);
  const excerpt =
    p.body?.slice(0, 90) ||
    (p.media.length ? `${p.media.length} photo or video` : p.embed_url ? 'Video link' : '');
  return (
    <ButtonBase
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      sx={{
        width: '100%',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 0.75,
        p: 1.5,
        borderRadius: 3,
        border: selected ? 2 : 1,
        borderColor: selected ? 'secondary.dark' : 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
        <Typography sx={{ fontWeight: 700, flex: 1, minWidth: 0 }} noWrap>
          {p.author.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 'none' }}>
          {shortTime(p.created_at)}
        </Typography>
      </Box>
      {excerpt && (
        <Typography variant="body2" color="text.secondary" noWrap>
          {excerpt}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <ModerationStatusChip status={p.status} reportCount={row.report_count} />
        {why && (
          <Typography variant="body2" color="text.secondary">
            {why}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  );
}
