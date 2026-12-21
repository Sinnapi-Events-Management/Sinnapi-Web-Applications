import { Button, Typography } from '@sinnapi/ui';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import type { EscrowModel } from '@/lib/types';
import { needsYou, nextStep } from '../../schema';

type Props = { escrow: EscrowModel; onConfirm: (e: EscrowModel) => void };

/**
 * The row's next step. When it is the client's move (the vendor marked the
 * booking complete), it is the one button on the row — "Confirm delivered" —
 * instead of a sentence; everything else is said in words. The click stops
 * here so it does not also open the details modal behind the row.
 */
export default function NextStepCell({ escrow: e, onConfirm }: Props) {
  if (needsYou(e)) {
    return (
      <Button
        size="small"
        variant="contained"
        color="success"
        disableElevation
        startIcon={<TaskAltIcon />}
        onClick={(ev) => {
          ev.stopPropagation();
          onConfirm(e);
        }}
        sx={{ whiteSpace: 'nowrap' }}
      >
        Confirm delivered
      </Button>
    );
  }
  return (
    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 260 }}>
      {nextStep(e)}
    </Typography>
  );
}
