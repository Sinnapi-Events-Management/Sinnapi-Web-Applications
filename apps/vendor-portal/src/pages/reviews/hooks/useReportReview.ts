import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rpcErrorMessage } from '@sinnapi/ui';
import { supabase } from '@/lib/supabase';
import { REPORT_ERRORS, type ReportReason } from '../schema';

/**
 * Sends one review to Sinnapi's moderators (`report_review`). Reporting the
 * same review twice while the first report is open is a no-op on the server,
 * so a double tap is harmless. The list is refreshed so the card shows
 * "Reported" at once.
 */
export function useReportReview(onDone: () => void) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (input: { reviewId: string; reason: ReportReason; details: string }) => {
      const { error: rpcError } = await supabase.rpc('report_review', {
        p_review_id: input.reviewId,
        p_reason: input.reason,
        p_details: input.details.trim() || null,
      });
      if (rpcError) throw rpcError;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['v-reviews'] });
      onDone();
    },
    onError: (e) => setError(rpcErrorMessage(e, REPORT_ERRORS)),
  });

  return {
    send: (reviewId: string, reason: ReportReason, details: string) => {
      setError(null);
      mutation.mutate({ reviewId, reason, details });
    },
    busy: mutation.isPending,
    error,
    clearError: () => setError(null),
  };
}
