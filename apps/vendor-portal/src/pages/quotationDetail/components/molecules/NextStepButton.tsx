import { Link as RouterLink } from 'react-router-dom';
import { Button } from '@sinnapi/ui';
import type { QuotePrimary } from '../../utils/quoteNextStep';

type Props = {
  primary: QuotePrimary;
  /** Opens the builder or scrolls to the package order; links navigate themselves. */
  onClick: () => void;
  size?: 'medium' | 'large';
};

/**
 * The page's one main button, drawn by the summary card (desktop) and the
 * phone bar from the same `next.primary`, so both always show the same thing.
 * Gold (`secondary`), 48px tall: vendors are mostly on Android phones.
 */
export default function NextStepButton({ primary, onClick, size = 'large' }: Props) {
  const common = {
    variant: 'contained' as const,
    color: 'secondary' as const,
    size,
    fullWidth: true,
    disableElevation: true,
    sx: { minHeight: 48, whiteSpace: 'nowrap' },
  };

  if (primary.kind === 'link') {
    return (
      <Button {...common} component={RouterLink} to={primary.to}>
        {primary.label}
      </Button>
    );
  }
  return (
    <Button {...common} onClick={onClick}>
      {primary.label}
    </Button>
  );
}
