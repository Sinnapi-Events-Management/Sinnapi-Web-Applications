import type { Metadata } from 'next';
import EscrowPolicyContainer from '@/containers/escrowPolicy';
import { escrowPolicy } from '@sinnapi/content';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Escrow Policy',
  description:
    escrowPolicy.subtitle ??
    'How Sinnapi Escrow holds and releases payments between clients and vendors.',
  path: '/escrow-policy',
  og: { kind: 'page', key: 'escrowPolicy' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function EscrowPolicyPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Escrow Policy', path: '/escrow-policy' }],
        })}
      />
      <EscrowPolicyContainer />
    </>
  );
}
