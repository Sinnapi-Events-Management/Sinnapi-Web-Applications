import type { ReactNode } from 'react';
import { formatAmount } from '@sinnapi/ui';
import ShieldIcon from '@mui/icons-material/ShieldOutlined';
import SendIcon from '@mui/icons-material/SendOutlined';
import UndoIcon from '@mui/icons-material/UndoOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAltOutlined';
import KpiFigure from '@/components/stats/KpiFigure';
import Pill from '@/components/stats/Pill';
import SummaryStrip, {
  SummaryNote as Note,
  type SummaryCell,
} from '@/components/stats/SummaryStrip';
import type { CurrencyTotal, EscrowSummary as Summary, EscrowTab } from '../../schema';

type Props = {
  summary: Summary | undefined;
  loading: boolean;
  activeTab: EscrowTab;
  onPickTab: (tab: EscrowTab) => void;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * Where the client's money is, in four figures (user's choice, 2026-12-20):
 * held by Sinnapi now, sent on to vendors, refunded, and how many escrows are
 * waiting on the client. Money per currency, never converted. "Held" is
 * paid less already sent (see `heldAmount` for how it differs from the
 * dashboard's figure). Each cell filters the list to its tab.
 */
export default function EscrowSummary({ summary, loading, activeTab, onPickTab }: Props) {
  return (
    <SummaryStrip
      label="Escrow summary"
      cells={loading || !summary ? null : buildCells(summary, activeTab, onPickTab)}
    />
  );
}

function buildCells(
  s: Summary,
  activeTab: EscrowTab,
  onPickTab: (tab: EscrowTab) => void,
): SummaryCell[] {
  const cell = (
    tab: EscrowTab,
    label: string,
    rest: Pick<SummaryCell, 'icon' | 'figure' | 'footer'>,
  ): SummaryCell => {
    const active = activeTab === tab;
    return {
      key: label,
      label,
      active,
      onClick: () => onPickTab(active ? 'all' : tab),
      ariaLabel: `${label}: show ${active ? 'all escrow' : 'these bookings'}`,
      ...rest,
    };
  };

  return [
    cell('in_progress', 'Held by Sinnapi', {
      icon: <ShieldIcon />,
      ...money(
        s.held,
        s.heldCount > 0 ? (
          <Pill dot="success">{plural(s.heldCount, 'booking')} protected</Pill>
        ) : (
          <Note>Nothing held right now</Note>
        ),
      ),
    }),
    cell('completed', 'Sent to vendors', {
      icon: <SendIcon />,
      ...money(s.released, <Note>Advances and balances</Note>),
    }),
    cell('problems', 'Refunded to you', {
      icon: <UndoIcon />,
      ...money(s.refunded, <Note>Back in your account</Note>),
    }),
    cell('needs_you', 'Needs you', {
      icon: <TaskAltIcon />,
      figure: <KpiFigure kind="count" value={s.counts.needs_you} />,
      footer:
        s.counts.needs_you > 0 ? (
          <Pill dot="warning">Confirm delivery</Pill>
        ) : (
          <Note>Nothing to do</Note>
        ),
    }),
  ];
}

/** The main currency as the figure, any other currency as a pill under it. */
function money(totals: CurrencyTotal[], fallbackFooter: ReactNode) {
  const [main, ...others] = totals;
  return {
    figure: main ? (
      <KpiFigure kind="money" currency={main.currency} amount={main.amount} />
    ) : (
      <KpiFigure kind="count" value={0} />
    ),
    footer: others.length
      ? others.map((o) => <Pill key={o.currency}>+ {formatAmount(o.amount, o.currency)}</Pill>)
      : fallbackFooter,
  };
}
