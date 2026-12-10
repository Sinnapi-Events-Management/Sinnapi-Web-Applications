import { Box, Typography } from '@mui/material';
import { reportReasonLabel, shortTime } from '@sinnapi/ui/posts';
import type { ModerationReport } from '../../schema';

/** Who reported, why, and anything they wrote. Open reports first. */
export default function ReportList({ reports }: { reports: ModerationReport[] }) {
  if (reports.length === 0) return null;
  const open = reports.filter((r) => r.status === 'open');
  const closed = reports.filter((r) => r.status !== 'open');
  return (
    <Box component="section" aria-labelledby="reports-title">
      <Typography id="reports-title" component="h3" sx={{ fontWeight: 700, mb: 1 }}>
        Reports ({open.length} open{closed.length ? `, ${closed.length} closed` : ''})
      </Typography>
      <Box
        component="ul"
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1 }}
      >
        {[...open, ...closed].map((r) => (
          <Box
            component="li"
            key={r.id}
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              px: 1.5,
              py: 1,
              opacity: r.status === 'open' ? 1 : 0.6,
            }}
          >
            <Typography variant="body2">
              <strong>{reportReasonLabel(r.reason)}</strong> · {r.reporter.name ?? 'Someone'} ·{' '}
              {shortTime(r.created_at)}
              {r.status !== 'open' ? ` · ${r.status}` : ''}
            </Typography>
            {r.details && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                “{r.details}”
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
