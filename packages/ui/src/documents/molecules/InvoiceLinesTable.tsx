'use client';
import { Box } from '@mui/material';
import { PAPER } from '../paper';
import { formatDocumentAmount } from '../money';
import type { InvoiceLineView } from '../types';

/** A visible line between rows: `rule`, not the near-invisible `hairline`. */
const ROW_LINE = `1px solid ${PAPER.rule}`;

const HEAD_SX = {
  textAlign: 'right' as const,
  px: 1.5,
  py: 1.25,
  fontSize: 10.5,
  letterSpacing: '1px',
  color: PAPER.muted,
  bgcolor: PAPER.tableHead,
  borderBottom: ROW_LINE,
  fontWeight: 700,
  whiteSpace: 'nowrap' as const,
};
const CELL_SX = {
  px: 1.5,
  py: 1.5,
  borderBottom: ROW_LINE,
  textAlign: 'right' as const,
  verticalAlign: 'top',
  whiteSpace: 'nowrap' as const,
  fontVariantNumeric: 'lining-nums tabular-nums',
};

/** The frame around the lines: a rounded box, so the header band has corners. */
const FRAME_SX = {
  border: ROW_LINE,
  borderRadius: '10px',
  overflow: 'hidden',
  color: PAPER.ink,
  fontSize: 13,
};

const qty = (n: number) => n.toLocaleString('en-UG', { maximumFractionDigits: 2 });

/**
 * The goods and services on an invoice. Extra charges (transport, service)
 * are not here — they sit in the summary under the discount, because the
 * discount does not apply to them.
 *
 * ROW LINES (2026-12-20, user's choice). A tinted header band and a clear
 * horizontal line between every row, inside a rounded frame, with no vertical
 * lines. The old rows were split by the near-white `hairline`, so an invoice
 * with one item looked as if it had no table at all. The PDF draws the same
 * frame (`financialPdf/invoice.ts`).
 *
 * Below `sm` each line is stacked — the item, then "qty × price" and its
 * amount — instead of a four-column table. The table used to scroll sideways
 * on phones, which nobody discovered: the unit and amount columns simply
 * looked cut off ("5" for 599,962). (2026-11-17)
 */
export function InvoiceLinesTable({
  items,
  currency,
}: {
  items: InvoiceLineView[];
  currency: string;
}) {
  // The last row's own line would double the frame's bottom border.
  const lastRow = { '&:last-of-type': { borderBottom: 'none' } };
  const lastRowCells = { '& tr:last-of-type > td': { borderBottom: 'none' } };

  return (
    <>
      {/* Phones: one stacked block per line. */}
      <Box sx={{ ...FRAME_SX, display: { xs: 'block', sm: 'none' } }}>
        <Box
          sx={{
            ...HEAD_SX,
            textAlign: 'left',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>ITEM</span>
          <span>AMOUNT</span>
        </Box>
        {items.length === 0 && (
          <Box sx={{ px: 1.5, py: 1.5, color: PAPER.muted }}>No items yet.</Box>
        )}
        {items.map((item, i) => (
          <Box
            key={`m-${i}-${item.description}`}
            sx={{ px: 1.5, py: 1.25, borderBottom: ROW_LINE, ...lastRow }}
          >
            <Box sx={{ lineHeight: 1.45, overflowWrap: 'anywhere', fontWeight: 600 }}>
              {item.description}
            </Box>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 1,
                mt: 0.25,
                fontVariantNumeric: 'lining-nums tabular-nums',
              }}
            >
              <Box component="span" sx={{ color: PAPER.muted }}>
                {qty(item.quantity)} × {formatDocumentAmount(item.unitPrice, currency)}
              </Box>
              <Box component="span" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                {formatDocumentAmount(item.lineTotal, currency)}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>

      {/* From `sm`: the four-column table. */}
      <Box sx={{ ...FRAME_SX, display: { xs: 'none', sm: 'block' } }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Box
            component="table"
            sx={{
              width: '100%',
              minWidth: 460,
              borderCollapse: 'collapse',
              fontSize: 13,
              color: PAPER.ink,
              ...lastRowCells,
            }}
          >
            <thead>
              <tr>
                <Box component="th" scope="col" sx={{ ...HEAD_SX, textAlign: 'left' }}>
                  DESCRIPTION
                </Box>
                <Box component="th" scope="col" sx={{ ...HEAD_SX, width: 72 }}>
                  QTY
                </Box>
                <Box component="th" scope="col" sx={{ ...HEAD_SX, width: 132 }}>
                  UNIT PRICE
                </Box>
                <Box component="th" scope="col" sx={{ ...HEAD_SX, width: 142 }}>
                  AMOUNT
                </Box>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <Box
                    component="td"
                    colSpan={4}
                    sx={{ ...CELL_SX, textAlign: 'left', color: PAPER.muted }}
                  >
                    No items yet.
                  </Box>
                </tr>
              )}
              {items.map((item, i) => (
                <tr key={`${i}-${item.description}`}>
                  <Box
                    component="td"
                    sx={{
                      ...CELL_SX,
                      textAlign: 'left',
                      whiteSpace: 'normal',
                      lineHeight: 1.45,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {item.description}
                  </Box>
                  <Box component="td" sx={CELL_SX}>
                    {qty(item.quantity)}
                  </Box>
                  <Box component="td" sx={CELL_SX}>
                    {formatDocumentAmount(item.unitPrice, currency)}
                  </Box>
                  <Box component="td" sx={{ ...CELL_SX, fontWeight: 600 }}>
                    {formatDocumentAmount(item.lineTotal, currency)}
                  </Box>
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>
      </Box>
    </>
  );
}
