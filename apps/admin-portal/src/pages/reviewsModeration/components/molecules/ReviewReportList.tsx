import { Box, Chip, Stack, Typography } from '@mui/material';
import { fullTime } from '@sinnapi/ui/posts';
import { reasonLabel, type ReviewReport } from '../../schema';

const STATUS: Record<ReviewReport['status'], string> = {
  open: 'Open',
  reviewed: 'Reviewed',
  actioned: 'Acted on',
  dismissed: 'Closed, kept up',
};

/** Every report on the review, newest first: who, why, their words, and how it ended. */
export default function ReviewReportList({ reports }: { reports: ReviewReport[] }) {
  if (reports.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Nobody has reported this review.
      </Typography>
    );
  }
  return (
    <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {reports.map((r) => (
        <Box
          component="li"
          key={r.id}
          sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider' }}
        >
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography fontWeight={700}>{reasonLabel(r.reason)}</Typography>
            <Chip
              size="small"
              variant={r.status === 'open' ? 'filled' : 'outlined'}
              color={r.status === 'open' ? 'warning' : 'default'}
              label={STATUS[r.status] ?? r.status}
            />
            <Box sx={{ flex: 1 }} />
            <Typography variant="caption" color="text.secondary">
              {fullTime(r.created_at)}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Reported by {r.reporter.name ?? 'the vendor'}
          </Typography>
          {r.details && (
            <Typography
              variant="body2"
              sx={{ mt: 0.75, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              “{r.details}”
            </Typography>
          )}
        </Box>
      ))}
    </Stack>
  );
}
