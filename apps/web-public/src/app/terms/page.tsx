import type { Metadata } from 'next';
import TermsContainer from '@/containers/terms';
import { generalTerms } from '@sinnapi/content';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Terms of Service',
  description:
    generalTerms.subtitle ?? 'The general terms governing use of the Sinnapi event marketplace.',
  path: '/terms',
  og: { kind: 'page', key: 'terms' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function TermsPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Terms of Service', path: '/terms' }],
        })}
      />
      <TermsContainer />
    </>
  );
}
