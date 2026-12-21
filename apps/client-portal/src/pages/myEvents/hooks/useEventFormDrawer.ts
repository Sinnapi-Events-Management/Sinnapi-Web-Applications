import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { MyEventModel } from '@/lib/types';
import { toInsertPayload, toUpdatePayload, type EventFormValues } from '../schema';
import { invalidateEventCaches } from './eventCaches';

/** Create a new event, or edit the one given. */
export type EventDrawerMode = { kind: 'create' } | { kind: 'edit'; event: MyEventModel };

/**
 * Owns the post/edit drawer: which mode it is in, and the write behind it.
 *
 * One drawer for both because they are one form: the same fields, the same
 * rules, and a client who edits an event should meet exactly the screen they
 * posted it on.
 *
 * The session is re-read at submit time rather than trusted from render: the
 * write is RLS-scoped to `posted_by = auth.uid()`, so a session that expired
 * while the drawer was open has to fail with a message the user can act on
 * instead of a raw policy violation.
 */
export function useEventFormDrawer() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<EventDrawerMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const openCreate = useCallback(() => {
    setErr(null);
    setMode({ kind: 'create' });
  }, []);

  const openEdit = useCallback((event: MyEventModel) => {
    setErr(null);
    setMode({ kind: 'edit', event });
  }, []);

  const close = useCallback(() => {
    setMode(null);
    setErr(null);
  }, []);

  /** Writes the event. Returns true on success so the drawer can close. */
  const save = useCallback(
    async (values: EventFormValues): Promise<boolean> => {
      if (!mode) return false;
      setBusy(true);
      setErr(null);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setBusy(false);
        setErr('Your session has expired. Sign in again to save your event.');
        return false;
      }

      const { error } =
        mode.kind === 'create'
          ? await supabase.from('events').insert(toInsertPayload(values, { postedBy: user.id }))
          : await supabase
              .from('events')
              .update(toUpdatePayload(values))
              .eq('id', mode.event.id)
              .eq('posted_by', user.id);

      setBusy(false);
      if (error) {
        setErr(error.message);
        return false;
      }
      setMode(null);
      invalidateEventCaches(qc);
      return true;
    },
    [mode, qc],
  );

  return { mode, isOpen: mode !== null, busy, err, openCreate, openEdit, close, save };
}
