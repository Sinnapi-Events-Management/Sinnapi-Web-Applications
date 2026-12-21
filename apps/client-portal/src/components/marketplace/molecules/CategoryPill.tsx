import { ButtonBase, Box } from '@sinnapi/ui';

type Props = {
  label: string;
  count?: number;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
};

/**
 * One category in the rail: a rounded pill with its result count. Selected is
 * the solid brand gold; the rest are quiet outlines, so the one that is
 * narrowing the grid is never in doubt.
 */
export default function CategoryPill({ label, count, selected, disabled, onClick }: Props) {
  return (
    <ButtonBase
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      sx={{
        flexShrink: 0,
        scrollSnapAlign: 'start',
        gap: 0.75,
        px: 1.75,
        height: 38,
        borderRadius: 999,
        border: 1,
        fontSize: 15,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        transition: 'background-color .15s ease, border-color .15s ease, color .15s ease',
        ...(selected
          ? {
              bgcolor: 'secondary.main',
              borderColor: 'secondary.main',
              color: 'secondary.contrastText',
            }
          : {
              bgcolor: 'background.paper',
              borderColor: 'divider',
              color: 'text.primary',
              '&:hover': { borderColor: 'secondary.main' },
            }),
        '&.Mui-disabled': { opacity: 0.45 },
        '&.Mui-focusVisible': {
          outline: '2px solid',
          outlineColor: 'secondary.main',
          outlineOffset: 2,
        },
      }}
    >
      {label}
      {count !== undefined && (
        <Box
          component="span"
          sx={{
            fontSize: 12.5,
            fontWeight: 700,
            minWidth: 22,
            px: 0.75,
            borderRadius: 999,
            lineHeight: '20px',
            textAlign: 'center',
            fontVariantNumeric: 'lining-nums tabular-nums',
            bgcolor: selected ? 'rgba(255,255,255,.22)' : 'action.hover',
          }}
        >
          {count}
        </Box>
      )}
    </ButtonBase>
  );
}
