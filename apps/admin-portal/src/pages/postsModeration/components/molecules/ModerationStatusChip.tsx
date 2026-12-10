import { Chip } from '@mui/material';
import type { PostStatus } from '@sinnapi/ui/posts';

const LOOK: Record<
  PostStatus,
  { label: string; color: 'warning' | 'error' | 'default' | 'success' }
> = {
  held: { label: 'Waiting for review', color: 'warning' },
  hidden: { label: 'Hidden by reports', color: 'error' },
  removed: { label: 'Removed', color: 'default' },
  published: { label: 'Published', color: 'success' },
};

export default function ModerationStatusChip({
  status,
  reportCount,
}: {
  status: PostStatus;
  reportCount?: number;
}) {
  const look = LOOK[status];
  const label =
    status === 'hidden' && reportCount
      ? `Hidden after ${reportCount} reports`
      : status === 'published' && reportCount
        ? `${reportCount} open report${reportCount === 1 ? '' : 's'}`
        : look.label;
  return (
    <Chip
      size="small"
      variant="outlined"
      color={status === 'published' && reportCount ? 'warning' : look.color}
      label={label}
      sx={{ fontWeight: 700 }}
    />
  );
}
