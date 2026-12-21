import { RecordCard, StatusChip } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { PaymentListModel } from '@/lib/types';
import PaymentAmount from '../atoms/PaymentAmount';
import { methodLabel, payeeName, paymentDate } from '../../schema';

type Props = { payment: PaymentListModel; onOpen: (p: PaymentListModel) => void };

/**
 * One payment on a phone: who it was for and the amount on top, date and
 * method under it, status bottom right. The whole card opens the details.
 */
export default function PaymentCard({ payment: p, onOpen }: Props) {
  return (
    <RecordCard
      title={payeeName(p)}
      amount={<PaymentAmount amount={p.amount} currency={p.currency} status={p.status} />}
      meta={[formatDate(paymentDate(p)), methodLabel(p.provider_method), p.bookings?.reference_no]
        .filter(Boolean)
        .join(' · ')}
      chip={<StatusChip status={p.status} />}
      onClick={() => onOpen(p)}
    />
  );
}
