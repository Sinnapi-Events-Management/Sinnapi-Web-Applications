import { getPeriodOption, type AnalyticsPeriod } from '@sinnapi/ui/analytics';

/**
 * A client books a handful of times a year, so the dashboard opens on the
 * year rather than the kit's 30-day default — a month-long window is empty
 * for most clients most of the time, and an empty chart reads as broken.
 */
export const DASHBOARD_DEFAULT_PERIOD: AnalyticsPeriod = '12m';

/** The RPC's window for a period: its span in days and its bucket size. */
export function periodWindow(period: AnalyticsPeriod) {
  const option = getPeriodOption(period);
  return { days: option.days, granularity: option.unit, option };
}

/** "Last 12 months" → "last 12 months", for use mid-sentence. */
export function periodPhrase(period: AnalyticsPeriod): string {
  const long = getPeriodOption(period).longLabel;
  return long.charAt(0).toLowerCase() + long.slice(1);
}
