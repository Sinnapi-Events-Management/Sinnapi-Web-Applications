import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { MyEventModel } from '@/lib/types';
import { isClosedStatus } from '../schema';
import { invalidateEventCaches } from './eventCaches';

/** The confirmation currently on screen, and the event it is about. */
export type LifecycleIntent = { kind: 'close' | 'reopen' | 'delete'; event: MyEventModel };

type PgError = { message?: string; details?: string | null; code?: string } | null;

/**
 * Words for what the database said. `event_has_commitments` is the guard in
 * 20261220000004 (user's choice: deleting is blocked in the database while a
 * booking or quote still hangs off the event); its `detail` carries the counts.
 */
function lifecycleError(error: PgError): string {
  const msg = error?.message ?? '';
  if (msg.includes('event_has_commitments')) {
    const counts = error?.details ? ` (${error.details})` : '';
    return `This event still has bookings or quotes linked to it${counts}, so it can't be deleted. Close it instead: vendors stop seeing it and nothing is lost.`;
  }
  if (msg.includes('event_not_found')) {
    return 'This event no longer exists, or it is not yours to change. Refresh the page.';
  }
  if (msg.includes('delete_my_event') && msg.includes('does not exist')) {
    // The migration is written but not yet applied to this database.
    return 'Deleting events is not available yet. Close the event instead.';
  }
  return msg || 'Something went wrong. Try again.';
}

/**
 * Close, reopen and delete for one event at a time — whichever the client has
 * open a confirmation for.
 *
 * Closing is a status change, not a delete: `closed` drops the event out of
 * `events_public_read`, so vendors stop seeing it, while every booking and
 * quote under it stays exactly as it was. Reopening puts it back to
 * `published`. Both go through the owner's own RLS write.
 *
 * Deleting goes through `delete_my_event`, which the database refuses while
 * anything still hangs off the event — so the confirm dialog can stay simple
 * and the rule cannot be skipped by calling the table directly.
 */
export function useEventLifecycle() {
  const qc = useQueryClient();
  const [intent, setIntent] = useState<LifecycleIntent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback((next: LifecycleIntent) => {
    setError(null);
    setIntent(next);
  }, []);

  const cancel = useCallback(() => {
    if (busy) return;
    setIntent(null);
    setError(null);
  }, [busy]);

  const confirm = useCallback(async () => {
    if (!intent) return;
    setBusy(true);
    setError(null);

    const { event, kind } = intent;
    const { error: dbError } =
      kind === 'delete'
        ? await supabase.rpc('delete_my_event', { p_event_id: event.id })
        : await supabase
            .from('events')
            .update({ status: kind === 'close' ? 'closed' : 'published' })
            .eq('id', event.id);

    setBusy(false);
    if (dbError) {
      setError(lifecycleError(dbError));
      return;
    }
    setIntent(null);
    invalidateEventCaches(qc);
  }, [intent, qc]);

  return { intent, busy, error, ask, cancel, confirm };
}

/** Whether "Close" or "Reopen" is the event's toggle. */
export const closeToggleKind = (event: MyEventModel): 'close' | 'reopen' =>
  isClosedStatus(event.status) ? 'reopen' : 'close';
