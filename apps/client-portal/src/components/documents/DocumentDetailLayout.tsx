import type { ReactNode } from 'react';
import { Box } from '@sinnapi/ui';

/** Clears the portal's fixed top bar; matches the quotation page's sticky rail. */
const RAIL_STICKY_TOP = 88;

type Props = {
  /** The printed document (InvoicePreview / ReceiptPreview). */
  paper: ReactNode;
  /** The summary card: money, next step, PDF and contact. */
  rail: ReactNode;
};

/**
 * The paper and its summary card (redesign 2026-12-20, same frame as the
 * quotation page).
 *
 * From `lg` the card is a sticky right column, so the amount and the button
 * stay in view while the client reads the paper. Two columns only from `lg`:
 * the portal sidebar takes about 264px, and at `md` a 340px rail would squeeze
 * the paper (seen on the quotation page, 2026-12-20). Below `lg` it is one
 * column with the card first: what is owed and what to do come before the
 * document itself.
 */
export default function DocumentDetailLayout({ paper, rail }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: 'minmax(0, 1fr) 340px',
          xl: 'minmax(0, 1fr) 380px',
        },
        columnGap: 3,
        rowGap: 2,
        alignItems: 'start',
      }}
    >
      <Box sx={{ order: { xs: 2, lg: 0 }, minWidth: 0 }}>{paper}</Box>
      <Box
        component="aside"
        aria-label="Summary"
        sx={{
          order: { xs: 1, lg: 0 },
          minWidth: 0,
          position: { lg: 'sticky' },
          top: { lg: RAIL_STICKY_TOP },
        }}
      >
        {rail}
      </Box>
    </Box>
  );
}
