import type { Metadata } from 'next';
import ApplyContainer from '@/containers/apply';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Become a vendor',
  description:
    'Apply to list your event business on Sinnapi — verified vendors reach more clients across Uganda with secure bookings and escrow-protected payments.',
  path: '/apply',
  og: { kind: 'page', key: 'apply' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function ApplyPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Become a vendor', path: '/apply' }],
        })}
      />
      <ApplyContainer />
    </>
  );
}
