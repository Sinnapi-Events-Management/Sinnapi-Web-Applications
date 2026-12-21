import type { ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Button } from '@sinnapi/ui';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import type { NextStepPrimary } from '../../hooks/useQuotationNextStep';

const PRIMARY_ICON: Record<NextStepPrimary['kind'], ReactElement> = {
  accept: <CheckCircleOutlineRoundedIcon />,
  book: <EventAvailableIcon />,
  'open-booking': <OpenInNewIcon />,
};

/**
 * The page's one leading button: Accept quote, Create booking or Open booking.
 * Drawn by the summary card (desktop) and the sticky bar (phone) from the same
 * `next.primary`, so both always show the same button.
 *
 * Accept is green (`success`), because the spec's tone for it is success and
 * it confirms a price. The rest use the portal's default gold.
 */
export default function NextStepButton({
  primary,
  disabled,
  size = 'large',
}: {
  primary: NextStepPrimary;
  disabled?: boolean;
  size?: 'medium' | 'large';
}) {
  const common = {
    variant: 'contained' as const,
    size,
    disableElevation: true,
    disabled,
    startIcon: PRIMARY_ICON[primary.kind],
    sx: { whiteSpace: 'nowrap' },
  };
  if (primary.kind === 'open-booking') {
    return (
      <Button {...common} fullWidth component={RouterLink} to={primary.to}>
        {primary.label}
      </Button>
    );
  }
  return (
    <Button
      {...common}
      fullWidth
      color={primary.kind === 'accept' ? 'success' : 'secondary'}
      onClick={primary.onClick}
    >
      {primary.label}
    </Button>
  );
}
