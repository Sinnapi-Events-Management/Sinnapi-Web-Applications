import PageHero from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';

type Props = {
  /** How many offers are live right now — the one number that earns the click. */
  total: number;
};

/**
 * Offers page header: the shared `PageHero`, with no action row — every filter
 * on this page is a link below it, and the offers themselves are the action.
 *
 * The count is in the headline rather than under it. "23 live offers" is the
 * whole proposition of this page, and it comes from the same query that
 * renders the grid, so it can never claim more than the page shows. The ticks
 * carry the rest: every offer has an end date (an offer without one is just a
 * lower price nobody hurries for), and claiming one returns a quote.
 */
export default function OffersHero({ total }: Props) {
  return (
    <PageHero
      title={
        total > 0 ? `${total} live ${total === 1 ? 'offer' : 'offers'}` : 'Offers on Sinnapi'
      }
      ticks={['From verified vendors', 'Every offer has an end date', 'Claim it as a quote']}
      image={IMAGES.bridalHeels}
      imagePosition="50% 45%"
    />
  );
}
