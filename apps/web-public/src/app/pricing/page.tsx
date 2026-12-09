import type { Metadata } from 'next';
import PricingContainer from '@/containers/pricing';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

export const revalidate = 21600;

const PAGE = {
  title: 'Pricing',
  description:
    'Sinnapi vendor subscription plans — Starter, Professional and Elite. Compare features and monthly or annual prices for listing your event business.',
  path: '/pricing',
  og: { kind: 'page', key: 'pricing' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Pricing', path: '/pricing' }],
        })}
      />
      <PricingContainer />
    </>
  );
}
