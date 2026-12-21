import {
  Box,
  BudgetMeter,
  Chip,
  Skeleton,
  Stack,
  Typography,
  budgetHeadline,
  formatAmount,
} from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { DashboardEventBudget, DashboardNextEvent } from '@/lib/types';
import { QuietPanel } from '@sinnapi/ui/router';
import InlineEmpty from '../molecules/InlineEmpty';
import { countdownLabel, daysUntil } from '../../schema/overview';

type Props = {
  event: DashboardNextEvent | null | undefined;
  budget: DashboardEventBudget | null;
  today: string | undefined;
  loading: boolean;
};

/**
 * The next event in a few lines: when, how many vendors are locked in, and —
 * when a budget is set — the same meter My Events shows, so budgets no longer
 * need a card of their own.
 */
export default function NextEventPanel({ event, budget, today, loading }: Props) {
  return (
    <QuietPanel
      title="Next event"
      link={event ? { to: `/my-events/${event.id}`, label: 'Open' } : undefined}
    >
      {loading ? (
        <Stack spacing={0.5}>
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="45%" />
        </Stack>
      ) : !event || !today ? (
        <InlineEmpty text="No event planned." cta={{ to: '/my-events', label: 'Plan an event' }} />
      ) : (
        <Stack spacing={1.25}>
          <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} noWrap>
                {event.title}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="div">
                {[formatDate(event.event_date), event.event_type, event.location]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Box>
            <Chip
              size="small"
              variant="outlined"
              label={countdownLabel(daysUntil(event.event_date, today))}
              sx={{ flexShrink: 0, fontWeight: 600 }}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {event.booked_count}
            </Box>{' '}
            booked ·{' '}
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {event.requested_count}
            </Box>{' '}
            awaiting reply
          </Typography>

          {budget && budget.budget_amount != null && (
            <Box>
              <BudgetMeter figures={budget} compact />
              <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
                {budgetHeadline(budget, formatAmount)}
              </Typography>
            </Box>
          )}
        </Stack>
      )}
    </QuietPanel>
  );
}
