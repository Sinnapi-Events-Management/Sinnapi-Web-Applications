import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { escrowErrorMessage } from '@/hooks/queries';
import type { EscrowModel } from '@/lib/types';

/**
 * "Confirm delivered", behind a confirmation: it sends the vendor the rest of
 * the money, which cannot be taken back from a table row by a stray tap. The
 * row (or the details modal) asks; the dialog this drives does it.
 */
export function useConfirmRelease() {
  const qc = useQueryClient();
  const [target, setTarget] = useState<EscrowModel | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback((e: EscrowModel) => {
    setError(null);
    setTarget(e);
  }, []);

  const cancel = useCallback(() => {
    if (!busy) setTarget(null);
  }, [busy]);

  const confirm = useCallback(async () => {
    if (!target) return;
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('client_confirm_release', {
      p_escrow_id: target.id,
    });
    setBusy(false);
    if (rpcError) {
      // `booking_not_completed` is a wire format, not a sentence for a client.
      setError(escrowErrorMessage(rpcError));
      return;
    }
    setTarget(null);
    qc.invalidateQueries({ queryKey: ['escrow'] });
    if (target.booking_id) {
      qc.invalidateQueries({ queryKey: ['booking-escrow', target.booking_id] });
      qc.invalidateQueries({ queryKey: ['booking', target.booking_id] });
    }
  }, [qc, target]);

  return { target, busy, error, ask, cancel, confirm };
}
