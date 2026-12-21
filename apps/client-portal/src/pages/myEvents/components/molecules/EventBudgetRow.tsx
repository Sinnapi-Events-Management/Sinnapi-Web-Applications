import {
  Box,
  BudgetMeter,
  BudgetStateChip,
  Skeleton,
  Stack,
  Typography,
  budgetHeadline,
  formatAmount,
} from '@sinnapi/ui';
import type { MyEventBudgetModel } from '@/lib/types';

type Props = {
  budget: MyEventBudgetModel | undefined;
  loading?: boolean;
};

/**
 * The budget block on an event card: what the client set aside, how much of
 * it is spoken for, and how much is left.
 *
 * The sentence under the bar leads with what is LEFT, not what was spent: a
 * client scanning this grid is deciding whether they can still afford
 * something, and "UGX 9,500,000 still available" answers that directly.
 *
 * The compact meter carries no legend; the full breakdown is on the event
 * page one tap away. A missing row renders a placeholder rather than a zeroed
 * meter: the budgets arrive on a second request, and an empty bar would claim
 * nothing is committed before we know.
 */
export default function EventBudgetRow({ budget, loading }: Props) {
  if (loading && !budget) {
    return (
      <Stack spacing={1}>
        <Skeleton width="45%" height={28} />
        <Skeleton variant="rounded" height={8} sx={{ borderRadius: 4 }} />
        <Skeleton variant="text" width="60%" />
      </Stack>
    );
  }

  if (!budget) return null;

  const none = budget.budget_amount == null;

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        bgcolor: 'background.default',
        border: 1,
        borderColor: 'divider',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{ mb: 1 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            sx={{ display: 'block', lineHeight: 1.3 }}
          >
            Budget
          </Typography>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: '1.0625rem',
              lineHeight: 1.3,
              fontVariantNumeric: 'lining-nums tabular-nums',
              color: none ? 'text.secondary' : 'text.primary',
            }}
            noWrap
          >
            {none ? 'Not set yet' : formatAmount(budget.budget_amount as number, budget.currency)}
          </Typography>
        </Box>
        {!none && <BudgetStateChip state={budget.state} usagePercent={budget.usage_percent} />}
      </Stack>

      {!none && <BudgetMeter figures={budget} compact />}

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: none ? 0 : 0.75 }}
      >
        {none
          ? 'Add a budget from the ••• menu to track spending.'
          : budgetHeadline(budget, formatAmount)}
      </Typography>
    </Box>
  );
}
