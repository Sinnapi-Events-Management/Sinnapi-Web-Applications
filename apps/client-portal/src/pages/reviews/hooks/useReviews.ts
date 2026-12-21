import { useCallback, useMemo, useState } from 'react';
import { reviewError, type ReviewDraft, type ReviewQueueRow } from '@sinnapi/ui/reviews';
import type { StatusTabOption } from '@sinnapi/ui';
import { useReviewQueue, useSaveReview } from '@/hooks/queries';
import { matchesQuery, sortRows, summarise, type ReviewTab } from '../schema';
import { useReviewListView } from './useReviewListView';

/**
 * The My ratings page: what the client still owes, what they have said, and
 * the one tap that writes either.
 *
 * ONE READ, TWO TABS. `get_my_review_queue` returns every booking the client
 * may review, and `review_id` decides which tab a row belongs to, so the tab
 * counts and the summary can never disagree with the rows under them.
 *
 * THE TAP IS THE WRITE, SO THE ROW MUST NOT RUN AWAY FROM IT. A first rating
 * sets `review_id`, which would move the row to the Rated tab out from under
 * the thumb that tapped it. `held` keeps rows first rated during this visit on
 * To rate until the page is left. Only first ratings are held: changing a
 * rating that already existed keeps the row where it is, on Rated. (The old
 * page held both, so fixing a star moved an old review back to the top.)
 *
 * `saved` is wider than `held`: every row saved during this visit, so each
 * card can confirm its own save. `changingId` is the rated card whose big
 * stars are open for a change. Busy and error state are per row, because
 * `save.isPending` would put every card into "Saving…" at once.
 */
export function useReviews() {
  const { data, isLoading, error } = useReviewQueue();
  const save = useSaveReview();
  const [editing, setEditing] = useState<ReviewQueueRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [held, setHeld] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [changingId, setChangingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ bookingId: string; message: string } | null>(null);

  const { rows, toRate, rated, summary } = useMemo(() => {
    const all = data ?? [];
    const isHeld = (row: ReviewQueueRow) => held.includes(row.booking_id);
    return {
      rows: all,
      toRate: all.filter((r) => !r.review_id || isHeld(r)),
      rated: all.filter((r) => r.review_id && !isHeld(r)),
      summary: summarise(all),
    };
  }, [data, held]);

  // To rate while there is anything on it, Rated otherwise — see the view hook.
  const view = useReviewListView(toRate.length > 0 ? 'to-rate' : 'rated');

  const visible = useMemo(() => {
    const source = view.tab === 'to-rate' ? toRate : rated;
    return sortRows(
      source.filter((r) => matchesQuery(r, view.query)),
      view.sort,
    );
  }, [view.tab, view.query, view.sort, toRate, rated]);

  const tabs: StatusTabOption<ReviewTab>[] = [
    // The badge counts what is genuinely waiting, not the rows held in place.
    { value: 'to-rate', label: 'To rate', count: summary.toRate },
    { value: 'rated', label: 'Rated', count: rated.length },
  ];

  const open = useCallback(
    (row: ReviewQueueRow) => {
      save.reset();
      setRowError(null);
      setEditing(row);
    },
    [save],
  );

  const close = useCallback(() => {
    save.reset();
    setEditing(null);
  }, [save]);

  const markSaved = useCallback((row: ReviewQueueRow) => {
    setSaved((prev) => (prev.includes(row.booking_id) ? prev : [...prev, row.booking_id]));
  }, []);

  const write = useCallback(
    async (row: ReviewQueueRow, draft: ReviewDraft) => {
      try {
        await save.mutateAsync({
          ...draft,
          reviewId: row.review_id,
          bookingId: row.booking_id,
        });
        return true;
      } catch (e) {
        setRowError({ bookingId: row.booking_id, message: reviewError(e) });
        return false;
      }
    },
    [save],
  );

  const rate = useCallback(
    async (row: ReviewQueueRow, rating: number) => {
      setBusyId(row.booking_id);
      setRowError(null);
      // The headline and words go back unchanged: `update_review` writes all
      // three columns every time, so leaving them out would erase them.
      const ok = await write(row, {
        rating,
        title: row.review_title ?? '',
        body: row.review_body ?? '',
      });
      setBusyId(null);
      if (!ok) return;
      markSaved(row);
      if (!row.review_id) {
        setHeld((prev) => (prev.includes(row.booking_id) ? prev : [...prev, row.booking_id]));
      }
      // A change is one tap; the big stars fold back once it has saved.
      setChangingId((current) => (current === row.booking_id ? null : current));
    },
    [write, markSaved],
  );

  const submit = useCallback(
    async (draft: ReviewDraft) => {
      if (!editing) return;
      if (await write(editing, draft)) {
        markSaved(editing);
        setEditing(null);
      }
      // On a failure the dialog stays open, holding the client's words.
    },
    [editing, write, markSaved],
  );

  const startChange = useCallback((row: ReviewQueueRow) => {
    setRowError(null);
    setChangingId(row.booking_id);
  }, []);

  const cancelChange = useCallback(() => {
    setRowError(null);
    setChangingId(null);
  }, []);

  return {
    rows,
    visible,
    tabs,
    summary,
    view,
    isLoading,
    error,

    /** Rows held on To rate this visit, so the card shows its big stars. */
    held,
    /** Saved this visit, for each card's own confirmation. */
    saved,
    busyId,
    rowError,
    changingId,
    startChange,
    cancelChange,
    rate,

    /** The row the composer is open for, or `null` when it is closed. */
    editing,
    open,
    close,
    submit,
    isSaving: save.isPending,
    saveError: save.error ? reviewError(save.error) : null,
  };
}

export type ReviewsPage = ReturnType<typeof useReviews>;
