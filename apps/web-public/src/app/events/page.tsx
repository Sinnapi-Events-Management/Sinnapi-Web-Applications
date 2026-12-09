import type { ComponentProps } from 'react';
import type { Metadata } from 'next';
import EventsContainer from '@/containers/events';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

export const revalidate = 1800;

const PAGE = {
  title: 'Events & inspiration',
  description:
    'Explore real events and inspiration from Uganda, and discover open events looking for vendors — weddings, introductions, corporate events and more.',
  path: '/events',
  og: { kind: 'page', key: 'events' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function EventsPage(props: ComponentProps<typeof EventsContainer>) {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'CollectionPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Events', path: '/events' }],
        })}
      />
      <EventsContainer {...props} />
    </>
  );
}
