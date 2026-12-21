import { Chip } from '@mui/material';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import { STATUS_LABEL, type ReviewStatus } from '../../schema';

/**
 * Where a review stands, plus its open reports. Reported is the one that
 * needs a decision, so it is the filled (warning) one; everything else is
 * outlined, the same way the posts console marks its queue.
 */
export default function ReviewStatusChip({
  status,
  openReports,
}: {
  status: ReviewStatus;
  openReports: number;
}) {
  if (openReports > 0 && status === 'published') {
    return (
      <Chip
        size="small"
        color="warning"
        icon={<FlagOutlined />}
        label={`${openReports} ${openReports === 1 ? 'report' : 'reports'}`}
        sx={{ fontWeight: 700 }}
      />
    );
  }
  const color = status === 'removed' ? 'error' : status === 'hidden' ? 'warning' : 'default';
  return (
    <Chip
      size="small"
      variant="outlined"
      color={color}
      label={STATUS_LABEL[status] ?? status}
      sx={{ fontWeight: 700 }}
    />
  );
}
