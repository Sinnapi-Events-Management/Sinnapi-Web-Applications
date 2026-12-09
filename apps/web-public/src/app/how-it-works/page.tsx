import type { Metadata } from 'next';
import HowItWorksContainer from '@/containers/howItWorks';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { howToSchema, webPageGraph } from '@/lib/seo/schema';
import {
  CLIENT_JOURNEY,
  VENDOR_JOURNEY,
} from '@/containers/howItWorks/organisms/journeySteps/data/journeys';

const PAGE = {
  title: 'How it works',
  description:
    'Discover verified vendors, request quotes, book securely with escrow, and manage your event — how Sinnapi works for clients and vendors.',
  path: '/how-it-works',
  og: { kind: 'page', key: 'howItWorks' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'How it works', path: '/how-it-works' }],
          extra: [
            howToSchema(CLIENT_JOURNEY, '/how-it-works#clients'),
            howToSchema(VENDOR_JOURNEY, '/how-it-works#vendors'),
          ],
        })}
      />
      <HowItWorksContainer />
    </>
  );
}
