import type { Metadata } from 'next';
import FaqContainer from '@/containers/faq';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'FAQ',
  description:
    'Answers to common questions about Sinnapi — finding verified vendors, quotations, escrow payments, and listing your event business.',
  path: '/faq',
  og: { kind: 'page', key: 'faq' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'FAQ', path: '/faq' }],
        })}
      />
      <FaqContainer />
    </>
  );
}
