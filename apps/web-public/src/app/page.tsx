import type { Metadata } from 'next';
import HomeContainer from '@/containers/home';
import { SITE } from '@/lib/config/site';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

// Home is revalidated periodically (ISR) for fresh featured vendors & events.
// Route-segment config must live in the page file; page content lives in the
// home container under @/containers/home.
export const revalidate = 3600;

const PAGE = {
  title: `${SITE.name} — ${SITE.tagline}`,
  absoluteTitle: true,
  description: SITE.description,
  path: '/',
  og: { kind: 'page', key: 'home' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
        })}
      />
      <HomeContainer />
    </>
  );
}
