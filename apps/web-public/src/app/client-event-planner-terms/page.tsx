import type { Metadata } from 'next';
import ClientTermsContainer from '@/containers/clientEventPlannerTerms';
import { clientTerms } from '@sinnapi/content';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Client & Event Planner Terms',
  description:
    clientTerms.subtitle ?? 'The terms governing clients and event planners using Sinnapi.',
  path: '/client-event-planner-terms',
  og: { kind: 'page', key: 'clientTerms' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function ClientTermsPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'WebPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Client & Event Planner Terms', path: '/client-event-planner-terms' }],
        })}
      />
      <ClientTermsContainer />
    </>
  );
}
