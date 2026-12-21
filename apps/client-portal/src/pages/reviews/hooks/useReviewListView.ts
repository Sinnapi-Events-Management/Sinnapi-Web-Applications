import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_SORT,
  REVIEW_SORT_OPTIONS,
  REVIEW_TABS,
  effectiveSort,
  type ReviewSort,
  type ReviewTab,
} from '../schema';

const TABS = new Set<string>(REVIEW_TABS);
const SORTS = new Set<string>(REVIEW_SORT_OPTIONS.map((s) => s.value));
const SEARCH_DEBOUNCE_MS = 200;

/**
 * Tab, search and sort for My ratings, kept in the URL the same way My Events
 * does it, so a refresh or the back button from a booking lands on the same
 * view.
 *
 * `fallbackTab` is the tab used when the URL names none. The page passes
 * To rate while anything is waiting (or was rated during this visit) and Rated
 * otherwise, so a client with nothing left to do lands on their history. A tab
 * the client picks is always written to the URL, so a change in that fallback
 * never moves them off the tab they chose.
 */
export function useReviewListView(fallbackTab: ReviewTab) {
  const [params, setParams] = useSearchParams();

  const rawTab = params.get('tab') ?? '';
  const rawSort = params.get('sort') ?? '';
  const tab: ReviewTab = TABS.has(rawTab) ? (rawTab as ReviewTab) : fallbackTab;
  const chosenSort: ReviewSort = SORTS.has(rawSort) ? (rawSort as ReviewSort) : DEFAULT_SORT;
  const query = params.get('q') ?? '';

  const [draft, setDraft] = useState(query);

  const write = useCallback(
    (key: string, value: string, fallback: string | null, replace = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || value === fallback) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  useEffect(() => {
    setDraft((current) => (current.trim() === query ? current : query));
  }, [query]);

  useEffect(() => {
    if (draft.trim() === query) return;
    const id = window.setTimeout(() => write('q', draft.trim(), '', true), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [draft, query, write]);

  return {
    tab,
    setTab: useCallback((next: ReviewTab) => write('tab', next, null), [write]),
    /** The sort applied on this tab (a star sort falls back on To rate). */
    sort: effectiveSort(tab, chosenSort),
    setSort: useCallback((next: string) => write('sort', next, DEFAULT_SORT), [write]),
    searchDraft: draft,
    setSearch: setDraft,
    clearSearch: useCallback(() => {
      setDraft('');
      write('q', '', '', true);
    }, [write]),
    query,
  };
}

export type ReviewListView = ReturnType<typeof useReviewListView>;
