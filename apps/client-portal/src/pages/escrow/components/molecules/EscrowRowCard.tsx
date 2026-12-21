import { Box, EscrowProgress, RecordCard, StatusChip, Typography } from '@sinnapi/ui';
import { formatDate } from '@/lib/config';
import type { EscrowModel } from '@/lib/types';
import EscrowPaidAmount from '../atoms/EscrowPaidAmount';
import NextStepCell from './NextStepCell';
import { bookingOf, needsYou, nextStep, vendorName } from '../../schema';

type Props = {
  escrow: EscrowModel;
  onOpen: (e: EscrowModel) => void;
  onConfirm: (e: EscrowModel) => void;
};

/**
 * One escrow on a phone: vendor and amount on top, booking code and event day
 * under them, the progress bar and next step as the footer, status bottom
 * right. The whole card opens the details. "Confirm delivered" sits in the
 * strip under the card, outside its tap area (a button inside a button
 * swallows the tap).
 */
export default function EscrowRowCard({ escrow: e, onOpen, onConfirm }: Props) {
  const b = bookingOf(e);
  return (
    <RecordCard
      title={vendorName(e)}
      amount={<EscrowPaidAmount escrow={e} />}
      meta={
        [b?.reference_no, b?.event_date && `Event ${formatDate(b.event_date)}`]
          .filter(Boolean)
          .join(' · ') || undefined
      }
      chip={<StatusChip status={e.status} domain="clientEscrow" />}
      footer={
        <Box sx={{ width: '100%' }}>
          <EscrowProgress status={e.status} hideLabel />
          {!needsYou(e) && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', mt: 0.75 }}
            >
              {nextStep(e)}
            </Typography>
          )}
        </Box>
      }
      onClick={() => onOpen(e)}
      extra={needsYou(e) ? <NextStepCell escrow={e} onConfirm={onConfirm} /> : undefined}
    />
  );
}
