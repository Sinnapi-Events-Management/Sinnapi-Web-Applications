import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_SORT,
  DEFAULT_TAB,
  EVENT_SORT_OPTIONS,
  EVENT_TABS,
  type EventSort,
  type EventTab,
} from '../schema';

const TABS = new Set<string>(EVENT_TABS.map((t) => t.value));
const SORTS = new Set<string>(EVENT_SORT_OPTIONS.map((s) => s.value));

/** How long typing pauses before the URL (and the grid) follow. */
const SEARCH_DEBOUNCE_MS = 200;

/**
 * Tab, search and sort for My Events, mirrored in the URL like Discover's
 * filters, so a refresh, the back button from an event, or a shared link
 * lands on the same view. Defaults are left out of the URL to keep it clean,
 * and a stale or hand-edited value falls back to the default rather than
 * showing an empty grid nobody can explain.
 *
 * The search box keeps its own draft so typing never waits on navigation;
 * the URL follows after a short pause, with `replace` so each keystroke is
 * not a history entry.
 */
export function useEventListView() {
  const [params, setParams] = useSearchParams();

  const rawTab = params.get('tab') ?? '';
  const rawSort = params.get('sort') ?? '';
  const tab: EventTab = TABS.has(rawTab) ? (rawTab as EventTab) : DEFAULT_TAB;
  const sort: EventSort = SORTS.has(rawSort) ? (rawSort as EventSort) : DEFAULT_SORT;
  const query = params.get('q') ?? '';

  const [draft, setDraft] = useState(query);

  const write = useCallback(
    (key: string, value: string, fallback: string, replace = false) => {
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

  // The URL is the truth; pull a back/forward navigation into the box. Only
  // when it really differs, or a pause after "hotel " would eat the space.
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
    setTab: useCallback((next: EventTab) => write('tab', next, DEFAULT_TAB), [write]),
    sort,
    setSort: useCallback((next: string) => write('sort', next, DEFAULT_SORT), [write]),
    /** What the box shows (instant). */
    searchDraft: draft,
    setSearch: setDraft,
    clearSearch: useCallback(() => {
      setDraft('');
      write('q', '', '', true);
    }, [write]),
    /** What the grid filters by (debounced). */
    query,
  };
}
