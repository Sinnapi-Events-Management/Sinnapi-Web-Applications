import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_SORT,
  REPLY_FILTERS,
  REVIEW_SORTS,
  filterReviewRows,
  sortReviewRows,
  type ReplyFilter,
  type ReviewRow,
  type ReviewSort,
  type StarFilter,
} from '../schema';

const TABS = new Set<string>(REPLY_FILTERS.map((t) => t.value));
const SORTS = new Set<string>(REVIEW_SORTS.map((s) => s.value));
const SEARCH_DEBOUNCE_MS = 200;

/**
 * Tab, star, search and sort over the list, and the rows that survive them.
 *
 * Kept in the URL (2026-12-20, same as the client's My ratings and My Events)
 * so the back button from a booking lands on the same view. A missing tab
 * falls back to To reply while anything is owed and All otherwise; a tab the
 * vendor picks is always written, so answering the last review does not move
 * them off the tab they are on.
 *
 * Filter first, sort second: that is what keeps "Lowest rated" meaning lowest
 * of what I am looking at. Clearing is one action, because a vendor who has
 * narrowed to nothing wants the whole list back, not to work out which control
 * is hiding it.
 */
export function useReviewFilters(rows: ReviewRow[], fallbackTab: ReplyFilter) {
  const [params, setParams] = useSearchParams();

  const rawTab = params.get('tab') ?? '';
  const rawSort = params.get('sort') ?? '';
  const rawStar = Number(params.get('star') ?? 0);
  const reply: ReplyFilter = TABS.has(rawTab) ? (rawTab as ReplyFilter) : fallbackTab;
  const sort: ReviewSort = SORTS.has(rawSort) ? (rawSort as ReviewSort) : DEFAULT_SORT;
  const star = (rawStar >= 1 && rawStar <= 5 ? rawStar : 0) as StarFilter;
  const term = params.get('q') ?? '';

  const [draft, setDraft] = useState(term);

  const write = useCallback(
    (entries: Record<string, string | null>, replace = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(entries)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  useEffect(() => {
    setDraft((current) => (current.trim() === term ? current : term));
  }, [term]);

  useEffect(() => {
    if (draft.trim() === term) return;
    const id = window.setTimeout(
      () => write({ q: draft.trim() || null }, true),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(id);
  }, [draft, term, write]);

  const visible = useMemo(
    () => sortReviewRows(filterReviewRows(rows, { reply, star, term }), sort),
    [rows, reply, star, term, sort],
  );

  return {
    visible,
    reply,
    setReply: useCallback((next: ReplyFilter) => write({ tab: next }), [write]),
    star,
    /** Tapping the score already selected clears it, so the bars toggle. */
    toggleStar: useCallback(
      (next: StarFilter) => write({ star: next === star || next === 0 ? null : String(next) }),
      [write, star],
    ),
    /** What the box shows (instant). */
    term: draft,
    setTerm: setDraft,
    clearTerm: useCallback(() => {
      setDraft('');
      write({ q: null }, true);
    }, [write]),
    sort,
    setSort: useCallback(
      (next: string) => write({ sort: next === DEFAULT_SORT ? null : next }),
      [write],
    ),
    /** True when search or the star is holding rows back (the tab is not a narrowing). */
    isNarrowed: star !== 0 || term !== '',
    clearAll: useCallback(() => {
      setDraft('');
      write({ star: null, q: null, tab: 'all' });
    }, [write]),
  };
}

export type ReviewFilters = ReturnType<typeof useReviewFilters>;
