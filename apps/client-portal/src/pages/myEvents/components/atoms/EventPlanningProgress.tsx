import type { ReactNode } from 'react';
import { Box, Skeleton, Stack, Typography } from '@sinnapi/ui';
import ChecklistRounded from '@mui/icons-material/ChecklistRounded';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import type { MyEventBudgetModel } from '@/lib/types';

type Props = {
  budget: MyEventBudgetModel | undefined;
  loading?: boolean;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * How far the planning has got: budget lines with a confirmed vendor out of
 * all lines, and how many vendors are involved. Both come from
 * `list_my_event_budgets`, which the old card fetched and never showed.
 *
 * "Booked" is the RPC's own rule (a confirmed, in-progress or completed
 * booking against the line), so this matches the event page's own count.
 */
export default function EventPlanningProgress({ budget, loading }: Props) {
  if (loading && !budget) return <Skeleton width="65%" />;
  if (!budget) return null;

  const total = budget.requirement_count ?? 0;
  const booked = Math.max(0, total - (budget.open_requirement_count ?? 0));
  const vendors = budget.vendor_count ?? 0;

  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
      useFlexGap
      flexWrap="wrap"
      sx={{ minWidth: 0 }}
    >
      <Item icon={<ChecklistRounded />}>
        {total === 0 ? 'No budget lines yet' : `${booked} of ${total} booked`}
      </Item>
      {vendors > 0 && <Item icon={<StorefrontOutlined />}>{plural(vendors, 'vendor')}</Item>}
    </Stack>
  );
}

function Item({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        color: 'text.secondary',
        '& svg': { fontSize: 16 },
      }}
    >
      {icon}
      <Typography
        variant="caption"
        fontWeight={600}
        sx={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        noWrap
      >
        {children}
      </Typography>
    </Box>
  );
}
