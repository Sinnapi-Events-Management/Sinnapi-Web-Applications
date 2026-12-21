import PaymentsIcon from '@mui/icons-material/PaymentsOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAltOutlined';
import ScheduleIcon from '@mui/icons-material/ScheduleOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import KpiFigure from '@/components/stats/KpiFigure';
import Pill from '@/components/stats/Pill';
import SummaryStrip, {
  SummaryNote as Note,
  type SummaryCell,
} from '@/components/stats/SummaryStrip';
import { formatMoney } from '@/lib/config';
import type { PaymentSummary, PaymentTab } from '../../schema';

type Props = {
  summary: PaymentSummary | undefined;
  loading: boolean;
  /** The tab a cell opens; the current one is marked. */
  activeTab: PaymentTab;
  onPickTab: (tab: PaymentTab) => void;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * Four figures over the payment list, in the shared `SummaryStrip`. Money is
 * shown per currency, never converted (the dashboard rule): the main currency
 * is the big figure, any other rides in a pill under it. Each cell filters
 * the list to its tab.
 */
export default function PaymentsSummary({ summary, loading, activeTab, onPickTab }: Props) {
  return (
    <SummaryStrip
      label="Payments summary"
      cells={loading || !summary ? null : buildCells(summary, activeTab, onPickTab)}
    />
  );
}

function buildCells(
  { paid, counts }: PaymentSummary,
  activeTab: PaymentTab,
  onPickTab: (tab: PaymentTab) => void,
): SummaryCell[] {
  const [main, ...others] = paid;
  const cell = (
    tab: PaymentTab,
    label: string,
    rest: Omit<SummaryCell, 'key' | 'label' | 'active' | 'onClick' | 'ariaLabel'>,
  ): SummaryCell => {
    const active = activeTab === tab;
    return {
      key: label,
      label,
      active,
      onClick: () => onPickTab(active ? 'all' : tab),
      ariaLabel: `${label}: show ${active ? 'all payments' : 'these payments'}`,
      ...rest,
    };
  };

  return [
    cell('succeeded', 'Total paid', {
      icon: <PaymentsIcon />,
      figure: main ? (
        <KpiFigure kind="money" currency={main.currency} amount={main.amount} />
      ) : (
        <KpiFigure kind="count" value={0} />
      ),
      footer: others.length ? (
        others.map((o) => <Pill key={o.currency}>+ {formatMoney(o.amount, o.currency)}</Pill>)
      ) : (
        <Note>{main ? 'All in one currency' : 'Nothing paid yet'}</Note>
      ),
    }),
    cell('succeeded', 'Payments', {
      icon: <TaskAltIcon />,
      figure: <KpiFigure kind="count" value={counts.succeeded} />,
      footer:
        counts.refunded > 0 ? (
          <Pill dot="secondary">{plural(counts.refunded, 'refund')}</Pill>
        ) : (
          <Note>Went through</Note>
        ),
    }),
    cell('pending', 'Pending', {
      icon: <ScheduleIcon />,
      figure: <KpiFigure kind="count" value={counts.pending} />,
      footer:
        counts.pending > 0 ? <Pill dot="warning">Being confirmed</Pill> : <Note>None waiting</Note>,
    }),
    cell('failed', 'Failed tries', {
      icon: <ErrorOutlineIcon />,
      figure: <KpiFigure kind="count" value={counts.failed} />,
      footer: <Note>No money taken</Note>,
    }),
  ];
}
