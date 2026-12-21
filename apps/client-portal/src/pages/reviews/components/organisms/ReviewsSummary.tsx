import type { ReactNode } from 'react';
import { Box, Card, Stack, Typography } from '@sinnapi/ui';
import StarOutlineRounded from '@mui/icons-material/StarOutlineRounded';
import TaskAltOutlined from '@mui/icons-material/TaskAltOutlined';
import ForumOutlined from '@mui/icons-material/ForumOutlined';
import KpiFigure from '@/components/stats/KpiFigure';
import Pill from '@/components/stats/Pill';
import type { ReviewsSummary as Summary } from '../../schema';

type Cell = { key: string; label: string; icon: ReactNode; value: number; footer: ReactNode };

/**
 * Three figures in one card split by hairlines: the same strip as the
 * Dashboard and My Events, built from the same `KpiFigure` and `Pill`. Three
 * across at every width. The labels are one word so they fit side by side on
 * a 320px phone, and the icons hide there to make room.
 */
export default function ReviewsSummary({ summary }: { summary: Summary }) {
  const cells: Cell[] = [
    {
      key: 'to-rate',
      label: 'To rate',
      icon: <StarOutlineRounded />,
      value: summary.toRate,
      footer:
        summary.toRate > 0 ? (
          <Pill dot="warning">Waiting</Pill>
        ) : (
          <Pill dot="success">All done</Pill>
        ),
    },
    {
      key: 'rated',
      label: 'Rated',
      icon: <TaskAltOutlined />,
      value: summary.rated,
      footer:
        summary.average != null ? (
          <Pill>Avg {summary.average.toFixed(1)} ★</Pill>
        ) : (
          <Note>None yet</Note>
        ),
    },
    {
      key: 'replies',
      label: 'Replies',
      icon: <ForumOutlined />,
      value: summary.replies,
      footer: <Note>{summary.replies === 1 ? 'From a vendor' : 'From vendors'}</Note>,
    },
  ];

  return (
    <Card
      variant="outlined"
      component="section"
      aria-label="Ratings summary"
      sx={{ borderRadius: 3, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
    >
      {cells.map((cell, i) => (
        <Stack
          key={cell.key}
          spacing={{ xs: 0.75, sm: 1.25 }}
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            minWidth: 0,
            borderRight: i < cells.length - 1 ? 1 : 0,
            borderColor: 'divider',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box
              sx={{
                display: { xs: 'none', sm: 'grid' },
                width: 28,
                height: 28,
                borderRadius: 1.5,
                placeItems: 'center',
                bgcolor: 'action.hover',
                color: 'text.secondary',
                flexShrink: 0,
                '& svg': { fontSize: 16 },
              }}
            >
              {cell.icon}
            </Box>
            <Typography variant="body2" color="text.secondary" fontWeight={600} noWrap>
              {cell.label}
            </Typography>
          </Stack>
          <KpiFigure kind="count" value={cell.value} />
          <Box sx={{ minWidth: 0, display: 'flex', flexWrap: 'wrap' }}>{cell.footer}</Box>
        </Stack>
      ))}
    </Card>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <Typography variant="caption" color="text.secondary" noWrap>
    {children}
  </Typography>
);
