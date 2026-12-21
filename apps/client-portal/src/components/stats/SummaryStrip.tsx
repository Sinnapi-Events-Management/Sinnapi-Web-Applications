import type { ReactNode } from 'react';
import { Box, ButtonBase, Card, Skeleton, Stack, Typography } from '@sinnapi/ui';

export type SummaryCell = {
  key: string;
  label: string;
  icon: ReactNode;
  /** A `KpiFigure`. */
  figure: ReactNode;
  /** `Pill`s or a `SummaryNote`. */
  footer: ReactNode;
  /** This cell's filter is the one applied; it reads as selected. */
  active: boolean;
  onClick: () => void;
  /** Spoken name of the button, e.g. "Held by Sinnapi: show these escrows". */
  ariaLabel: string;
};

type Props = {
  /** Names the region for screen readers, e.g. "Escrow summary". */
  label: string;
  cells: SummaryCell[] | null;
};

/**
 * Four figures in one card split by hairlines (Payments, Escrow): a 2×2 grid
 * on phones, one row of four from `md`. Each cell is a button that filters
 * the list under it, so the strip doubles as a shortcut on phones, where the
 * tab row scrolls. `cells = null` draws the skeleton.
 */
export default function SummaryStrip({ label, cells }: Props) {
  return (
    <Card
      variant="outlined"
      component="section"
      aria-label={label}
      sx={{
        borderRadius: 3,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
      }}
    >
      {!cells
        ? [0, 1, 2, 3].map((i) => (
            <Box key={i} sx={{ p: { xs: 2, sm: 2.5 }, ...dividerSx(i) }}>
              <Skeleton variant="text" width="45%" />
              <Skeleton variant="text" width="75%" height={40} />
              <Skeleton variant="text" width="55%" />
            </Box>
          ))
        : cells.map((cell, i) => (
            <ButtonBase
              key={cell.key}
              onClick={cell.onClick}
              aria-pressed={cell.active}
              aria-label={cell.ariaLabel}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: { xs: 1, sm: 1.25 },
                textAlign: 'left',
                p: { xs: 2, sm: 2.5 },
                minWidth: 0,
                ...dividerSx(i),
                bgcolor: cell.active ? 'action.selected' : 'transparent',
                transition: 'background-color 120ms',
                '&:hover, &.Mui-focusVisible': {
                  bgcolor: cell.active ? 'action.selected' : 'action.hover',
                },
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <Box
                  sx={{
                    display: { xs: 'none', sm: 'grid' },
                    width: 28,
                    height: 28,
                    borderRadius: 1.5,
                    placeItems: 'center',
                    bgcolor: 'action.hover',
                    color: 'text.secondary',
                    flexShrink: 0,
                    '& svg': { fontSize: 16 },
                  }}
                >
                  {cell.icon}
                </Box>
                <Typography variant="body2" color="text.secondary" fontWeight={600} noWrap>
                  {cell.label}
                </Typography>
              </Stack>
              <Box sx={{ minWidth: 0 }}>{cell.figure}</Box>
              <Box sx={{ minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {cell.footer}
              </Box>
            </ButtonBase>
          ))}
    </Card>
  );
}

/** A quiet one-line caption for a cell's footer. */
export const SummaryNote = ({ children }: { children: ReactNode }) => (
  <Typography variant="caption" color="text.secondary" noWrap>
    {children}
  </Typography>
);

/** Hairlines between cells: a 2×2 grid on phones, one row of four from `md`. */
function dividerSx(index: number) {
  return {
    borderStyle: 'solid',
    borderColor: 'divider',
    borderWidth: 0,
    borderRightWidth: { xs: index % 2 === 0 ? 1 : 0, md: index < 3 ? 1 : 0 },
    borderBottomWidth: { xs: index < 2 ? 1 : 0, md: 0 },
  };
}
