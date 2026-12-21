import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  balanceLine,
  documentErrorMessage,
  invoiceDisplayStatus,
  kampalaToday,
  toInvoiceView,
} from '@sinnapi/ui/documents';
import { useClientInvoice } from '@/hooks/documentQueries';
import { useDocumentDownload } from '@/hooks/useDocumentDownload';
import { dueWording } from '../schema/dueWording';

/**
 * What the client can do about this invoice, decided once for the summary card
 * and the phone's sticky bar.
 *
 *   pay        a booking invoice still owing: pay it through Sinnapi
 *   paid       a booking invoice settled through Sinnapi
 *   direct     owed to the vendor directly, following the printed instructions
 *   settled    nothing left to pay (direct invoice paid or overpaid)
 *   void       cancelled by the vendor
 */
export type InvoiceNextStep = 'pay' | 'paid' | 'direct' | 'settled' | 'void';

/**
 * `/invoices/:id`. A booking invoice is paid through Sinnapi, so it links to the
 * booking's checkout. Any other invoice is paid to the vendor directly, following
 * the instructions printed on it; the vendor then confirms it with a receipt.
 */
export function useInvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: row, isLoading, error } = useClientInvoice(id);
  const view = useMemo(() => (row ? toInvoiceView(row) : null), [row]);
  const download = useDocumentDownload();
  const today = kampalaToday();

  const derived = useMemo(() => {
    if (!row || !view) return null;
    const display = invoiceDisplayStatus(row.status, row.due_date, today);
    // A negative balance is "Overpaid by", never a minus figure.
    const balance = balanceLine(view.balanceDue, view.currency, 'Amount due');
    const isVoid = row.status === 'void';
    const isSettled = row.status === 'paid' || row.status === 'overpaid';
    const isEscrow = row.payment_channel === 'sinnapi_escrow' && !!row.booking_id;

    let next: InvoiceNextStep;
    if (isVoid) next = 'void';
    else if (isEscrow) next = isSettled ? 'paid' : 'pay';
    else next = isSettled ? 'settled' : 'direct';

    return {
      display,
      balance,
      next,
      due: isVoid || isSettled ? null : dueWording(row.due_date, today),
      payHref: isEscrow ? `/bookings/${row.booking_id}` : null,
    };
  }, [row, view, today]);

  return {
    row,
    view,
    derived,
    isLoading,
    errorMessage: error ? documentErrorMessage(error, 'This invoice could not be loaded.') : null,
    download: {
      run: () => view && void download.downloadInvoice(view),
      busy: download.busy,
      error: download.error,
    },
  };
}

export type InvoiceDetailState = ReturnType<typeof useInvoiceDetail>;
