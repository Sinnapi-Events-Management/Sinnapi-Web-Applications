import { Box, Stack, ToggleButton, ToggleButtonGroup, formatAmount } from '@sinnapi/ui';
import { TrendAreaChart, type TrendPoint } from '@sinnapi/ui/analytics';
import type { SpendingView } from '../../hooks/useDashboard';
import type { CategoryRow } from '../../schema/overview';
import { QuietPanel } from '@sinnapi/ui/router';
import CurrencySwitch from '../molecules/CurrencySwitch';
import CategoryBars from '../molecules/CategoryBars';
import InlineEmpty from '../molecules/InlineEmpty';

type Props = {
  view: SpendingView;
  onView: (view: SpendingView) => void;
  points: TrendPoint[];
  categories: CategoryRow[];
  currency: string | null;
  currencies: string[];
  onCurrency: (currency: string) => void;
  periodLabel: string;
  loading: boolean;
};

const CHART_HEIGHT = 220;

/**
 * One card, two views of the same money: when it went out, and what it went
 * on. Tabs instead of two side-by-side charts halve the space the page spends
 * on spending. Lazy-loaded so `recharts` stays off the first paint.
 */
export default function SpendingCard({
  view,
  onView,
  points,
  categories,
  currency,
  currencies,
  onCurrency,
  periodLabel,
  loading,
}: Props) {
  const nothing = !loading && (!currency || points.every((p) => Number(p.amount) === 0));

  return (
    <QuietPanel
      title="Spending"
      meta={currency ? `${periodLabel} · ${currency}` : periodLabel}
      action={
        <Stack direction="row" spacing={1}>
          <CurrencySwitch currencies={currencies} value={currency} onChange={onCurrency} />
          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, next: SpendingView | null) => next && onView(next)}
            aria-label="Spending view"
          >
            <ToggleButton value="time" sx={tabSx}>
              Over time
            </ToggleButton>
            <ToggleButton value="category" sx={tabSx}>
              By category
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      }
    >
      {nothing ? (
        <InlineEmpty
          text="No payments in this period."
          cta={{ to: '/discover', label: 'Find vendors' }}
        />
      ) : view === 'time' ? (
        <TrendAreaChart
          data={points}
          series={[{ key: 'amount', label: 'Paid', color: 'secondary', format: 'money' }]}
          valueFormat="money"
          tooltipFormat={(v) => formatAmount(v, currency ?? 'UGX')}
          loading={loading}
          height={CHART_HEIGHT}
        />
      ) : (
        // Same height as the chart so switching tabs does not move the page.
        <Box sx={{ minHeight: CHART_HEIGHT, overflowY: 'auto' }}>
          <CategoryBars rows={categories} currency={currency ?? 'UGX'} />
        </Box>
      )}
    </QuietPanel>
  );
}

const tabSx = { textTransform: 'none', px: 1.25, py: 0.25, whiteSpace: 'nowrap' } as const;
