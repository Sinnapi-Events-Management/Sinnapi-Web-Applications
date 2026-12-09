import type { Metadata } from 'next';
import AboutContainer from '@/containers/about';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'About',
  description:
    'Sinnapi is a trusted marketplace connecting clients with verified event service providers across Uganda and beyond — our mission, vision and story.',
  path: '/about',
  og: { kind: 'page', key: 'about' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'AboutPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'About', path: '/about' }],
        })}
      />
      <AboutContainer />
    </>
  );
}
