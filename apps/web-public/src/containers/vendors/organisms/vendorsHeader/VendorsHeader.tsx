import PageHero from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';
import HeaderSearch from './molecules/HeaderSearch';

/**
 * Top of the vendors page: the shared `PageHero` with the search box as its
 * action row. Featured vendors follow directly beneath it.
 */
export default function VendorsHeader() {
  return (
    <PageHero
      title="Find verified event vendors in Uganda"
      ticks={['Verified vendors', 'Free to search', 'Compare quotes']}
      image={IMAGES.ceremonyLawn}
    >
      <HeaderSearch />
    </PageHero>
  );
}
