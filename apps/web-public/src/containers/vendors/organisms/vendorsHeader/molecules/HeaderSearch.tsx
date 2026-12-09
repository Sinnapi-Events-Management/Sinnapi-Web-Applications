'use client';
import PageHeroSearch from '@/components/organisms/pageHero/PageHeroSearch';
import { useVendorsSearchInput } from '../../../hooks/useVendorsSearchInput';

/**
 * The vendors page's one search box, in the page header: the shared
 * `PageHeroSearch` driven by the vendors search-as-you-type hook. Pressing
 * Search also scrolls the results into view.
 */
export default function HeaderSearch() {
  const { value, setValue, submit, clear, clearsFilters } = useVendorsSearchInput();

  return (
    <PageHeroSearch
      value={value}
      onChange={setValue}
      onSubmit={submit}
      onClear={clear}
      clearsFilters={clearsFilters}
      placeholder="Search e.g. photographer, cakes, Kampala"
      label="Search vendors"
    />
  );
}
