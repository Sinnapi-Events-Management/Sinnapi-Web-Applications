import { Box, Stack, Typography, formatAmount } from '@sinnapi/ui';
import type { CategoryRow } from '../../schema/overview';

type Props = { rows: CategoryRow[]; currency: string };

/**
 * Spend by category as ranked bars rather than a donut: it reads in one
 * glance, stays legible with a single category (a donut of one slice is just
 * a ring), and needs no chart library.
 */
export default function CategoryBars({ rows, currency }: Props) {
  return (
    <Stack spacing={1.75} sx={{ py: 1 }}>
      {rows.map((row) => (
        <Box key={row.name}>
          <Stack direction="row" justifyContent="space-between" spacing={1} sx={{ mb: 0.5 }}>
            <Typography variant="body2" noWrap>
              {row.name}
            </Typography>
            <Typography variant="body2" fontWeight={600} sx={{ whiteSpace: 'nowrap' }}>
              {formatAmount(row.amount, currency)}
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {Math.round(row.share * 100)}%
              </Typography>
            </Typography>
          </Stack>
          <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover', overflow: 'hidden' }}>
            <Box
              sx={{
                height: '100%',
                width: `${Math.max(row.share * 100, 2)}%`,
                borderRadius: 3,
                bgcolor: 'secondary.main',
              }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
