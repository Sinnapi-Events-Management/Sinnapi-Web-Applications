import Pill from '@/components/stats/Pill';
import type { ReviewRowStatus } from '../../schema';

const COPY: Record<
  ReviewRowStatus,
  { label: string; dot: 'success' | 'warning' | 'secondary' | 'error' }
> = {
  waiting: { label: 'Not rated yet', dot: 'warning' },
  'just-rated': { label: 'Rated', dot: 'success' },
  editable: { label: 'You can change it', dot: 'secondary' },
  final: { label: 'Vendor replied · final', dot: 'success' },
  'taken-down': { label: 'Taken down', dot: 'error' },
};

/**
 * Where a rating stands, as one small tag. The dot gives the status a colour,
 * but the words carry the meaning, so it never depends on colour alone. Built
 * on the same `Pill` the Dashboard and My Events use.
 */
export default function ReviewStatusPill({ status }: { status: ReviewRowStatus }) {
  const { label, dot } = COPY[status];
  return <Pill dot={dot}>{label}</Pill>;
}
