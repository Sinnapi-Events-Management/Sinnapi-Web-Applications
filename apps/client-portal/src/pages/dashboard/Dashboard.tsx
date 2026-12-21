import { lazy, Suspense } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Skeleton, Stack, Typography } from '@sinnapi/ui';
import { PeriodSelector } from '@sinnapi/ui/analytics';
import SearchIcon from '@mui/icons-material/Search';
import { useDashboard } from './hooks/useDashboard';
import { periodPhrase } from './schema/period';
import KpiStrip from './components/organisms/KpiStrip';
import TodoPanel from './components/organisms/TodoPanel';
import NextEventPanel from './components/organisms/NextEventPanel';
import UpcomingList from './components/organisms/UpcomingList';
import ActivityPanel from './components/organisms/ActivityPanel';
import SavedVendorsPanel from './components/organisms/SavedVendorsPanel';

// The chart pulls in `recharts`; loading it on demand keeps it off the
// portal's landing paint, where the figures and to-dos matter first.
const SpendingCard = lazy(() => import('./components/organisms/SpendingCard'));

/**
 * The client's home — lean single view (user's choice, 2026-12-20, round 2).
 *
 * Built to fit about one desktop screen: one header row, the four figures in
 * one strip, then a main column (spending, upcoming bookings) beside a narrow
 * rail (to do, next event, saved vendors, recent activity). Quiet cards, no accent bars;
 * empty sections collapse to a single line. On a phone it is one column with
 * the to-dos lifted straight under the figures — the thing to act on first.
 */
export default function Dashboard() {
  const d = useDashboard();
  const phrase = periodPhrase(d.period);

  return (
    <>
      {/* One row: greeting left; period and the primary action right. */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
        spacing={{ xs: 1.5, md: 2 }}
        sx={{ mb: 2 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h1" sx={{ lineHeight: 1.2 }} noWrap>
            {d.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {d.refreshing ? 'Updating…' : `Showing the ${phrase}`}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
          <Box sx={{ flex: { xs: 1, md: 'none' }, display: 'flex', minWidth: 0 }}>
            <PeriodSelector value={d.period} onChange={d.setPeriod} />
          </Box>
          <Button
            component={RouterLink}
            to="/discover"
            variant="contained"
            startIcon={<SearchIcon />}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Find vendors
            </Box>
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
              Find
            </Box>
          </Button>
        </Stack>
      </Stack>

      {d.error ? (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={d.retry}>
              Try again
            </Button>
          }
        >
          Your dashboard could not load. Check your connection and try again.
        </Alert>
      ) : null}

      <Box sx={{ opacity: d.refreshing ? 0.6 : 1, transition: 'opacity 150ms' }}>
        <Box sx={{ mb: 2 }}>
          <KpiStrip
            kpis={d.data?.kpis}
            trend={d.data?.spend_trend}
            loading={d.loading}
            periodPhrase={phrase}
          />
        </Box>

        <Box sx={layoutSx}>
          {/* Main column */}
          <Box sx={columnSx}>
            <Box sx={{ order: 3, minWidth: 0 }}>
              <Suspense
                fallback={<Skeleton variant="rounded" height={300} sx={{ borderRadius: 3 }} />}
              >
                <SpendingCard
                  view={d.spendingView}
                  onView={d.setSpendingView}
                  points={d.trend}
                  categories={d.categories}
                  currency={d.currency}
                  currencies={d.currencies}
                  onCurrency={d.setCurrency}
                  periodLabel={d.periodOption.longLabel}
                  loading={d.loading}
                />
              </Suspense>
            </Box>
            <Box sx={{ order: 4 }}>
              <UpcomingList
                bookings={d.data?.upcoming ?? []}
                total={d.data?.kpis.upcoming_count ?? 0}
                today={d.data?.today}
                loading={d.loading}
              />
            </Box>
          </Box>

          {/* Rail */}
          <Box sx={columnSx}>
            <Box sx={{ order: 1 }}>
              <TodoPanel items={d.attention} loading={d.loading} />
            </Box>
            <Box sx={{ order: 2 }}>
              <NextEventPanel
                event={d.data?.next_event}
                budget={d.nextEventBudget}
                today={d.data?.today}
                loading={d.loading}
              />
            </Box>
            <Box sx={{ order: 5 }}>
              <SavedVendorsPanel
                vendors={d.savedVendors.vendors}
                total={d.savedVendors.total}
                loading={d.savedVendors.loading}
              />
            </Box>
            <Box sx={{ order: 6 }}>
              <ActivityPanel
                items={d.activity}
                loading={d.activityLoading}
                error={d.activityError}
              />
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
}

/**
 * Phone: one flex column. The two column wrappers are `display: contents`, so
 * their panels join that column and `order` interleaves them — to-dos and the
 * next event first, then spending, bookings, saved vendors and activity.
 * From `md`: a real two-column grid (main 2fr, rail 1fr), each column stacking
 * its own panels at their natural heights, so neither leaves gaps in the other.
 */
const layoutSx = {
  display: { xs: 'flex', md: 'grid' },
  flexDirection: 'column',
  gap: 2,
  gridTemplateColumns: { md: 'minmax(0, 2fr) minmax(280px, 1fr)' },
  alignItems: 'start',
} as const;

const columnSx = {
  display: { xs: 'contents', md: 'flex' },
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
} as const;
