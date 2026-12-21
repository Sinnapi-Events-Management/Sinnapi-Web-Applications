import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, ButtonBase, Card, Skeleton, Stack, Typography, formatAmount } from '@sinnapi/ui';
import { formatDelta } from '@sinnapi/ui/analytics';
import PaymentsIcon from '@mui/icons-material/PaymentsOutlined';
import ShieldIcon from '@mui/icons-material/ShieldOutlined';
import EventIcon from '@mui/icons-material/EventOutlined';
import RequestQuoteIcon from '@mui/icons-material/RequestQuoteOutlined';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import { formatDate } from '@/lib/config';
import type { DashboardKpisModel, DashboardTrendSeries } from '@/lib/types';
import KpiFigure from '@/components/stats/KpiFigure';
import MiniSpark from '../atoms/MiniSpark';
import Pill from '@/components/stats/Pill';
import { paidDelta } from '../../schema/overview';

type Props = {
  kpis: DashboardKpisModel | undefined;
  /** Per-currency spend series; the Paid cell draws its main currency's. */
  trend: DashboardTrendSeries[] | undefined;
  loading: boolean;
  periodPhrase: string;
};

type Cell = {
  key: string;
  label: string;
  icon: ReactNode;
  to: string;
  figure: ReactNode;
  spark?: number[];
  footer: ReactNode;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * The four headline figures in one card, split by hairlines (the Stripe /
 * Linear pattern). Each cell reads top to bottom: what it is, the figure, and
 * one line of context — a pill for a secondary fact, plain text otherwise.
 * Four across from `md`, 2×2 on phones; every cell opens the list behind it.
 */
export default function KpiStrip({ kpis, trend, loading, periodPhrase }: Props) {
  const cells = kpis ? buildCells(kpis, trend, periodPhrase) : [];

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
      }}
    >
      {loading || !kpis
        ? [0, 1, 2, 3].map((i) => (
            <Box key={i} sx={{ p: { xs: 2, sm: 2.5 }, ...dividerSx(i) }}>
              <Skeleton variant="text" width="45%" />
              <Skeleton variant="text" width="75%" height={40} />
              <Skeleton variant="text" width="55%" />
            </Box>
          ))
        : cells.map((cell, i) => (
            <ButtonBase
              key={cell.key}
              component={RouterLink}
              to={cell.to}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: 1.25,
                textAlign: 'left',
                p: { xs: 2, sm: 2.5 },
                minWidth: 0,
                ...dividerSx(i),
                transition: 'background-color 120ms',
                '& .kpi-arrow': { opacity: 0, transition: 'opacity 120ms, transform 120ms' },
                '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
                '&:hover .kpi-arrow, &.Mui-focusVisible .kpi-arrow': {
                  opacity: 1,
                  transform: 'translate(1px, -1px)',
                },
              }}
            >
              {/* Label row */}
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
                <Typography
                  variant="body2"
                  color="text.secondary"
                  fontWeight={600}
                  noWrap
                  sx={{ flex: 1 }}
                >
                  {cell.label}
                </Typography>
                <ArrowOutwardIcon
                  className="kpi-arrow"
                  sx={{
                    fontSize: 16,
                    color: 'text.secondary',
                    display: { xs: 'none', sm: 'block' },
                  }}
                />
              </Stack>

              {/* Figure, with a trend line where there is a series */}
              <Stack
                direction="row"
                alignItems="flex-end"
                justifyContent="space-between"
                spacing={1}
              >
                <Box sx={{ minWidth: 0 }}>{cell.figure}</Box>
                {cell.spark && (
                  <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
                    <MiniSpark values={cell.spark} />
                  </Box>
                )}
              </Stack>

              {/* Context */}
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
                useFlexGap
                sx={{ minWidth: 0, flexWrap: 'wrap', rowGap: 0.5, mt: 'auto' }}
              >
                {cell.footer}
              </Stack>
            </ButtonBase>
          ))}
    </Card>
  );
}

/**
 * Hairlines set on each cell directly. They used to come from nested child
 * selectors on the card, which lost to ButtonBase's own `border: 0` and never
 * drew.
 */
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

function buildCells(
  kpis: DashboardKpisModel,
  trend: DashboardTrendSeries[] | undefined,
  periodPhrase: string,
): Cell[] {
  const [paidMain, ...paidRest] = kpis.paid.filter((r) => Number(r.amount) > 0);
  const [escrowMain, ...escrowRest] = kpis.in_escrow.filter((r) => Number(r.amount) > 0);
  const delta = paidDelta(kpis);
  const spark = paidMain
    ? trend?.find((s) => s.currency === paidMain.currency)?.points.map((p) => Number(p.amount))
    : undefined;

  return [
    {
      key: 'paid',
      label: 'Paid',
      icon: <PaymentsIcon />,
      to: '/payments',
      figure: (
        <KpiFigure
          kind="money"
          currency={paidMain?.currency ?? 'UGX'}
          amount={paidMain?.amount ?? 0}
        />
      ),
      spark,
      footer: (
        <>
          {paidRest.map((r) => (
            <Pill key={r.currency}>+ {formatAmount(r.amount, r.currency)}</Pill>
          ))}
          {/* Neutral, not green/red: spending more is neither good nor bad
              for a client. Compared only within one currency (`paidDelta`). */}
          {delta !== null ? (
            <Pill>{formatDelta(delta)} vs previous</Pill>
          ) : (
            <Note>In the {periodPhrase}</Note>
          )}
        </>
      ),
    },
    {
      key: 'escrow',
      label: 'Held in escrow',
      icon: <ShieldIcon />,
      to: '/escrow',
      figure: (
        <KpiFigure
          kind="money"
          currency={escrowMain?.currency ?? 'UGX'}
          amount={escrowMain?.amount ?? 0}
        />
      ),
      footer: (
        <>
          {escrowRest.map((r) => (
            <Pill key={r.currency}>+ {formatAmount(r.amount, r.currency)}</Pill>
          ))}
          {kpis.escrow_count > 0 ? (
            <Pill dot="success">{plural(kpis.escrow_count, 'booking')} protected</Pill>
          ) : (
            <Note>Nothing held right now</Note>
          )}
        </>
      ),
    },
    {
      key: 'upcoming',
      label: 'Upcoming bookings',
      icon: <EventIcon />,
      to: '/bookings',
      figure: <KpiFigure kind="count" value={kpis.upcoming_count} />,
      footer: kpis.next_booking_date ? (
        <Pill dot="secondary">Next · {formatDate(kpis.next_booking_date)}</Pill>
      ) : (
        <Note>Nothing booked ahead</Note>
      ),
    },
    {
      key: 'quotes',
      label: 'Quotes to review',
      icon: <RequestQuoteIcon />,
      to: '/quotations',
      figure: <KpiFigure kind="count" value={kpis.quotes_to_review} />,
      footer:
        kpis.quotes_awaiting_vendor > 0 ? (
          <Pill dot="warning">{kpis.quotes_awaiting_vendor} awaiting vendors</Pill>
        ) : (
          <Note>None pending</Note>
        ),
    },
  ];
}
