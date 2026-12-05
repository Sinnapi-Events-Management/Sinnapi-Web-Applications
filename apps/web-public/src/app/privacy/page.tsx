import type { Metadata } from 'next';
import PrivacyContainer from '@/containers/privacy';
import { privacyPolicy } from '@sinnapi/content';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Privacy Policy',
  description: privacyPolicy.subtitle ?? 'How Sinnapi collects, uses and protects personal data.',
  path: '/privacy',
  og: { kind: 'page', key: 'privacy' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Privacy Policy', path: '/privacy' }],
        })}
      />
      <PrivacyContainer />
    </>
  );
}
