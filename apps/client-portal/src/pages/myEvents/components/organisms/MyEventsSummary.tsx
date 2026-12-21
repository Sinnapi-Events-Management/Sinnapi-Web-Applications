import type { ReactNode } from 'react';
import { Box, Card, Skeleton, Stack, Typography, formatAmount } from '@sinnapi/ui';
import EventOutlined from '@mui/icons-material/EventOutlined';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import TaskAltOutlined from '@mui/icons-material/TaskAltOutlined';
import ChecklistRounded from '@mui/icons-material/ChecklistRounded';
import KpiFigure from '@/components/stats/KpiFigure';
import Pill from '@/components/stats/Pill';
import { formatDate } from '@/lib/config';
import type { EventsSummary } from '../../schema';

type Props = {
  summary: EventsSummary;
  /** The budget rollups are still loading: money and planning cells wait. */
  budgetsLoading: boolean;
};

type Cell = { key: string; label: string; icon: ReactNode; figure: ReactNode; footer: ReactNode };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * Four figures about what is still being planned, in one card split by
 * hairlines: the same strip pattern as the Dashboard, built from the same
 * `KpiFigure` and `Pill`. Money is per currency with no conversion (the
 * user's rule): the largest currency is the figure, the others ride as pills.
 * Four across from `md`, 2×2 on phones.
 */
export default function MyEventsSummary({ summary, budgetsLoading }: Props) {
  const [budgetMain, ...budgetRest] = summary.budget;
  const [committedMain, ...committedRest] = summary.committed;
  const committedOf = budgetMain
    ? summary.committed.find((c) => c.currency === budgetMain.currency)
    : undefined;
  const usedPct =
    budgetMain && committedOf && budgetMain.amount > 0
      ? Math.round((committedOf.amount / budgetMain.amount) * 100)
      : null;

  const cells: Cell[] = [
    {
      key: 'upcoming',
      label: 'Upcoming events',
      icon: <EventOutlined />,
      figure: <KpiFigure kind="count" value={summary.upcomingCount} />,
      footer: summary.next?.event_date ? (
        <Pill dot="secondary">Next · {formatDate(summary.next.event_date)}</Pill>
      ) : (
        <Note>Nothing dated yet</Note>
      ),
    },
    {
      key: 'budget',
      label: 'Total budget',
      icon: <AccountBalanceWalletOutlined />,
      figure: budgetMain ? (
        <KpiFigure kind="money" currency={budgetMain.currency} amount={budgetMain.amount} />
      ) : (
        <KpiFigure kind="count" value={0} />
      ),
      footer: (
        <>
          {budgetRest.map((r) => (
            <Pill key={r.currency}>+ {formatAmount(r.amount, r.currency)}</Pill>
          ))}
          {budgetMain ? <Note>Across open events</Note> : <Note>No budgets set yet</Note>}
        </>
      ),
    },
    {
      key: 'committed',
      label: 'Committed',
      icon: <TaskAltOutlined />,
      figure: committedMain ? (
        <KpiFigure kind="money" currency={committedMain.currency} amount={committedMain.amount} />
      ) : (
        <KpiFigure kind="count" value={0} />
      ),
      footer: (
        <>
          {committedRest
            .filter((r) => r.amount > 0)
            .map((r) => (
              <Pill key={r.currency}>+ {formatAmount(r.amount, r.currency)}</Pill>
            ))}
          {usedPct != null ? (
            <Pill dot={usedPct > 100 ? 'warning' : 'success'}>{usedPct}% of budget</Pill>
          ) : (
            <Note>Confirmed bookings</Note>
          )}
        </>
      ),
    },
    {
      key: 'planning',
      label: 'Lines booked',
      icon: <ChecklistRounded />,
      figure: (
        <Stack direction="row" alignItems="baseline" spacing={0.75}>
          <KpiFigure kind="count" value={summary.totalLines - summary.openLines} />
          <Typography component="span" color="text.secondary" fontWeight={600}>
            / {summary.totalLines}
          </Typography>
        </Stack>
      ),
      footer:
        summary.vendorCount > 0 ? (
          <Pill>{plural(summary.vendorCount, 'vendor')} involved</Pill>
        ) : summary.openLines > 0 ? (
          <Pill dot="warning">{plural(summary.openLines, 'line')} to fill</Pill>
        ) : (
          <Note>Add lines from an event</Note>
        ),
    },
  ];

  return (
    <Card
      variant="outlined"
      component="section"
      aria-label="Planning summary"
      sx={{
        borderRadius: 3,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
      }}
    >
      {cells.map((cell, i) => {
        // The upcoming count comes from the events themselves; the rest wait for the rollup.
        const waiting = budgetsLoading && cell.key !== 'upcoming';
        return (
          <Stack
            key={cell.key}
            spacing={1.25}
            sx={{ p: { xs: 1.75, sm: 2.5 }, minWidth: 0, ...dividerSx(i) }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1.5,
                  display: 'grid',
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
            {waiting ? (
              <Skeleton width="70%" height={36} />
            ) : (
              <Box sx={{ minWidth: 0 }}>{cell.figure}</Box>
            )}
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              useFlexGap
              sx={{ minWidth: 0, flexWrap: 'wrap', rowGap: 0.5, mt: 'auto' }}
            >
              {waiting ? <Skeleton width="50%" /> : cell.footer}
            </Stack>
          </Stack>
        );
      })}
    </Card>
  );
}

/** Hairlines per cell: right edge between columns, bottom edge on the phone's first row. */
function dividerSx(index: number) {
  return {
    borderStyle: 'solid',
    borderColor: 'divider',
    borderWidth: 0,
    borderRightWidth: { xs: index % 2 === 0 ? 1 : 0, md: index < 3 ? 1 : 0 },
    borderBottomWidth: { xs: index < 2 ? 1 : 0, md: 0 },
  };
}

const Note = ({ children }: { children: ReactNode }) => (
  <Typography variant="caption" color="text.secondary" noWrap>
    {children}
  </Typography>
);
