import type { ComponentProps } from 'react';
import type { Metadata } from 'next';
import VendorsContainer from '@/containers/vendors';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';
import { pageMetadata } from '@/lib/seo/metadata';
import {
  countActiveFilters,
  parseVendorsSearchParams,
  type VendorsSearchParams,
} from '@/containers/vendors/utils/searchParams';

export const revalidate = 900; // ISR

/**
 * Where a filtered view of the directory should be indexed.
 *
 * A single category or a single region already has its own landing page
 * (`/vendors/category/:key`, `/vendors/region/:key`) listing the same vendors,
 * so the filtered directory points its canonical there instead of competing
 * with it. Every other combination — free text, price bands, stacked facets,
 * re-sorts — is a view of the directory, and canonicalises to `/vendors`.
 */
function canonicalFor(params: VendorsSearchParams): string {
  if (countActiveFilters(params) === 1) {
    if (params.category) return `/vendors/category/${encodeURIComponent(params.category)}`;
    if (params.region) return `/vendors/region/${encodeURIComponent(params.region)}`;
  }
  return '/vendors';
}

export function generateMetadata({
  searchParams,
}: {
  searchParams: VendorsSearchParams;
}): Metadata {
  return pageMetadata({
    title: 'Find verified event vendors in Uganda',
    description:
      'Browse and compare trusted, verified event service providers in Uganda — photographers, caterers, venues, decorators, MCs and more. Free to search.',
    path: canonicalFor(parseVendorsSearchParams(searchParams)),
    og: { kind: 'page', key: 'vendors' },
  });
}

export default function VendorsPage(props: ComponentProps<typeof VendorsContainer>) {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'CollectionPage',
          path: '/vendors',
          name: 'Find verified event vendors in Uganda',
          description: 'Browse and compare trusted, verified event service providers in Uganda.',
          og: { kind: 'page', key: 'vendors' },
          crumbs: [{ name: 'Vendors', path: '/vendors' }],
        })}
      />
      <VendorsContainer {...props} />
    </>
  );
}
