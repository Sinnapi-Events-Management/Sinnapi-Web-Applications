import type { Metadata } from 'next';
import VendorTermsContainer from '@/containers/vendorTerms';
import { vendorTerms } from '@sinnapi/content';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Vendor Terms',
  description:
    vendorTerms.subtitle ?? 'The terms governing vendors listed on the Sinnapi marketplace.',
  path: '/vendor-terms',
  og: { kind: 'page', key: 'vendorTerms' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function VendorTermsPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Vendor Terms', path: '/vendor-terms' }],
        })}
      />
      <VendorTermsContainer />
    </>
  );
}
