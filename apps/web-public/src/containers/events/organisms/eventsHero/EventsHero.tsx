import PageHero from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import type { FilterOption } from '@/lib/types';
import HeroSearchForm from './molecules/HeroSearchForm';

/**
 * Events page header: the shared `PageHero` with the live search box as its
 * action row. The occasion quick-filter chips that used to sit under the box
 * are gone from here: the toolbar below has the same occasion filter, and the
 * header stays as slim as every other page's.
 *
 * Stays a Server Component; only the search box ships JS. It reads the current
 * filters straight from the URL, so the occasion vocabulary is the only thing
 * threaded through — reference data, not state.
 */
export default function EventsHero({ typeOptions }: { typeOptions: FilterOption[] }) {
  return (
    <PageHero
      title="Find the event. Bring it to life."
      ticks={['Real events and ideas', 'Search by occasion or town', 'Free to browse']}
      image={IMAGES.receptionAutumn}
      imagePosition="50% 45%"
    >
      <HeroSearchForm typeOptions={typeOptions} />
    </PageHero>
  );
}
