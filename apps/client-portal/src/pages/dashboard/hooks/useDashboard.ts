import { useMemo, useState } from 'react';
import type { AnalyticsPeriod } from '@sinnapi/ui/analytics';
import { toNotificationView } from '@sinnapi/ui/notifications';
import { isClientVendorMessageNotification } from '@sinnapi/utils/constants';
import { formatDate } from '@/lib/config';
import {
  useClientDashboardOverview,
  useProfile,
  useRecentNotifications,
  useSavedVendorsPreview,
} from '@/hooks/queries';
import { resolveTarget } from '@/pages/notifications/schema';
import { DASHBOARD_DEFAULT_PERIOD, periodWindow } from '../schema/period';
import {
  attentionItems,
  categoryRows,
  dashboardCurrencies,
  firstName,
  greeting,
  trendPoints,
} from '../schema/overview';

// Four lines keep the right rail inside one screen; "View all" has the rest.
const ACTIVITY_LIMIT = 4;
const SAVED_VENDORS_LIMIT = 4;

export type SpendingView = 'time' | 'category';

/**
 * Everything the dashboard needs, behind one object.
 *
 * Three reads: the overview RPC (every figure, chart and list), the recent
 * notifications (the activity feed, which the top-bar bell already caches
 * under the same key family), and a few saved vendors (the shortlist panel —
 * kept out of the overview RPC because Discover's "Saved only" view must
 * read the same source). The page itself holds no state.
 */
export function useDashboard() {
  const [period, setPeriod] = useState<AnalyticsPeriod>(DASHBOARD_DEFAULT_PERIOD);
  const [spendingView, setSpendingView] = useState<SpendingView>('time');
  const span = periodWindow(period);

  const overview = useClientDashboardOverview(span.days, span.granularity);
  const { data: profile } = useProfile();
  const activityQuery = useRecentNotifications(ACTIVITY_LIMIT);
  const savedQuery = useSavedVendorsPreview(SAVED_VENDORS_LIMIT);

  const data = overview.data;
  // First paint only: a period switch keeps the old figures on screen
  // (`keepPreviousData`) and dims them instead of collapsing to skeletons.
  const loading = overview.isLoading;
  const refreshing = overview.isFetching && !overview.isLoading;

  // The chart currency is the client's choice once made, else their main one.
  const currencies = useMemo(() => dashboardCurrencies(data), [data]);
  const [pickedCurrency, setCurrency] = useState<string | null>(null);
  const currency =
    pickedCurrency && currencies.includes(pickedCurrency)
      ? pickedCurrency
      : (currencies[0] ?? null);

  const activity = useMemo(
    () =>
      (activityQuery.data ?? [])
        .map(toNotificationView)
        .filter((n) => !isClientVendorMessageNotification(n))
        .map((n) => ({ notification: n, to: resolveTarget(n)?.path ?? '/notifications' })),
    [activityQuery.data],
  );

  return {
    savedVendors: {
      vendors: savedQuery.data?.vendors ?? [],
      total: savedQuery.data?.total ?? 0,
      loading: savedQuery.isLoading,
    },
    title: `${greeting()}${firstName(profile?.full_name) ? `, ${firstName(profile?.full_name)}` : ''}`,
    period,
    setPeriod,
    periodOption: span.option,
    loading,
    refreshing,
    error: overview.error,
    retry: () => void overview.refetch(),
    data,
    attention: data ? attentionItems(data.attention, formatDate) : [],
    currencies,
    currency,
    setCurrency,
    trend: trendPoints(data, currency, span.granularity),
    categories: categoryRows(data, currency),
    spendingView,
    setSpendingView,
    // The next event's budget rides inside its panel rather than in a card of
    // its own: one less panel, and the meter sits beside the event it measures.
    nextEventBudget: data?.next_event
      ? (data.event_budgets.find((b) => b.event_id === data.next_event?.id) ?? null)
      : null,
    activity,
    activityLoading: activityQuery.isLoading,
    activityError: activityQuery.error,
  };
}

export type DashboardState = ReturnType<typeof useDashboard>;
