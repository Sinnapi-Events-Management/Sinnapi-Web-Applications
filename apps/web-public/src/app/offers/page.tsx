import type { Metadata } from 'next';
import { getServiceCategoryOptions } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo/metadata';
import {
  offersHref,
  parseOffersSearchParams,
  type OffersSearchParams,
} from '@/containers/offers/utils/searchParams';

/**
 * Ten minutes rather than the vendor directory's fifteen.
 *
 * An offer has a deadline on it, and this page prints how long is left. A
 * campaign that ended forty minutes ago and is still on a cached page is a
 * price claim the platform cannot honour — which is a different class of stale
 * from a vendor's biography being an hour old.
 */
export const revalidate = 600;

const DESCRIPTION =
  'Live discounts and promotions from verified event vendors on Sinnapi — photographers, caterers, venues, decorators and more. Every offer has a deadline and a real package behind it.';

/**
 * A category filter is its own indexable page ("photography offers" is a real
 * search), so it is self-canonical with its own title — the sitemap lists one
 * per category. A free-text search is not: it canonicalises to the category (or
 * the directory) it was run inside, so `?q=` permutations never compete.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: OffersSearchParams;
}): Promise<Metadata> {
  const query = parseOffersSearchParams(searchParams);
  const categories = query.category ? await getServiceCategoryOptions() : [];
  const category = categories.find((c) => c.key === query.category);

  if (!category) {
    return pageMetadata({
      title: 'Event vendor offers & discounts',
      description: DESCRIPTION,
      shareTitle: 'Live offers from verified event vendors',
      path: offersHref({ page: query.q ? 0 : query.page }),
      og: { kind: 'page', key: 'offers' },
    });
  }

  return pageMetadata({
    title: `${category.name} offers & discounts`,
    description: `Live ${category.name.toLowerCase()} offers and discounts from verified event vendors on Sinnapi. Every offer has a deadline and a real package behind it.`,
    path: offersHref({ category: category.key, page: query.q ? 0 : query.page }),
    og: { kind: 'category', id: category.key },
  });
}

export { default } from '@/containers/offers';
