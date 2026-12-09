'use client';
import PageHeroSearch from '@/components/organisms/pageHero/PageHeroSearch';
import type { FilterOption } from '@/lib/types';
import { useEventsSearchInput } from '../../../hooks/useEventsSearchInput';

/**
 * The hero's search pill — the page's primary action, and now a live one: the
 * grid below re-queries as the visitor types (debounced), instead of waiting for
 * a submit that reloads the whole page.
 *
 * It stays a real `<form>` with a real submit button rather than a bare input.
 * Enter has to work, mobile keyboards need a search action key to show, and
 * `role="search"` is what lets assistive tech jump straight here — none of which
 * a div with an onChange gives you. Submit's own job is small: flush the pending
 * debounce and scroll the results into view, since on a hero this tall the grid
 * the visitor just asked for is off screen.
 *
 * The hidden inputs that used to carry the active facets through a GET
 * navigation are gone with the navigation itself — filters live in the URL and
 * are never cleared by a search, so there is nothing left to carry.
 *
 * Emptying the box — by backspace or by the ✕ — resets the whole view rather
 * than just the search term; see `useEventsSearchInput` for why.
 */
export default function HeroSearchForm({ typeOptions }: { typeOptions: FilterOption[] }) {
  const { value, setValue, submit, clear, clearsFilters } = useEventsSearchInput(typeOptions);

  return (
    <PageHeroSearch
      value={value}
      onChange={setValue}
      onSubmit={submit}
      onClear={clear}
      clearsFilters={clearsFilters}
      placeholder="Search e.g. wedding, birthday, Kampala"
      label="Search events"
    />
  );
}
