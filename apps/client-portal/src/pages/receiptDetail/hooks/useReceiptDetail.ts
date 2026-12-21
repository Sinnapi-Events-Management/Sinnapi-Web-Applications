import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { documentErrorMessage, toReceiptView } from '@sinnapi/ui/documents';
import { useClientReceipt } from '@/hooks/documentQueries';
import { useDocumentDownload } from '@/hooks/useDocumentDownload';

/** `/receipts/:id` — a vendor's confirmation of a payment from this client. */
export function useReceiptDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: row, isLoading, error } = useClientReceipt(id);
  const view = useMemo(() => (row ? toReceiptView(row) : null), [row]);
  const download = useDocumentDownload();

  return {
    row,
    view,
    isLoading,
    errorMessage: error ? documentErrorMessage(error, 'This receipt could not be loaded.') : null,
    download: {
      run: () => view && void download.downloadReceipt(view),
      busy: download.busy,
      error: download.error,
    },
  };
}

export type ReceiptDetailState = ReturnType<typeof useReceiptDetail>;
