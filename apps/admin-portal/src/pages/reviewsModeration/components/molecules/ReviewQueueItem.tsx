import { Box, ButtonBase, Rating, Typography } from '@mui/material';
import { shortTime } from '@sinnapi/ui/posts';
import { reasonLabel, type AdminReview } from '../../schema';
import ReviewStatusChip from '../atoms/ReviewStatusChip';

/** One review in the queue: who rated whom, how, what they said, and why it is here. */
export default function ReviewQueueItem({
  row,
  selected,
  onSelect,
}: {
  row: AdminReview;
  selected: boolean;
  onSelect: () => void;
}) {
  const excerpt = (row.title || row.body || '').replace(/\s+/g, ' ').slice(0, 110);
  const reasons = row.open_reasons.map(reasonLabel).join(', ');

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
          {row.vendor.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 'none' }}>
          {shortTime(row.first_open_report_at ?? row.created_at)}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', minWidth: 0 }}>
        <Rating value={row.rating} readOnly size="small" sx={{ flex: 'none' }} />
        <Typography variant="body2" color="text.secondary" noWrap>
          by {row.client.name ?? 'a client'}
        </Typography>
      </Box>
      {excerpt ? (
        <Typography variant="body2" noWrap>
          {excerpt}
        </Typography>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          Stars only, no words
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <ReviewStatusChip status={row.status} openReports={row.open_reports} />
        {reasons && (
          <Typography variant="body2" color="text.secondary">
            {reasons}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  );
}
