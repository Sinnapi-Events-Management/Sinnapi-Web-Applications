import { IconButton, Stack } from '@sinnapi/ui';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';

type Props = {
  label: string;
  canBack: boolean;
  canForward: boolean;
  onScroll: (direction: 1 | -1) => void;
};

/** Back/forward buttons for a horizontal rail. Mouse users only need them, so hidden on touch-size screens. */
export default function RailArrows({ label, canBack, canForward, onScroll }: Props) {
  if (!canBack && !canForward) return null;
  const sx = {
    border: 1,
    borderColor: 'divider',
    bgcolor: 'background.paper',
    width: 32,
    height: 32,
  };
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}
    >
      <IconButton
        size="small"
        aria-label={`Scroll ${label} back`}
        disabled={!canBack}
        onClick={() => onScroll(-1)}
        sx={sx}
      >
        <ChevronLeftRounded fontSize="small" />
      </IconButton>
      <IconButton
        size="small"
        aria-label={`Scroll ${label} forward`}
        disabled={!canForward}
        onClick={() => onScroll(1)}
        sx={sx}
      >
        <ChevronRightRounded fontSize="small" />
      </IconButton>
    </Stack>
  );
}
