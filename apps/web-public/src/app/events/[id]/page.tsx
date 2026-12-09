import type { Metadata } from 'next';
import { getEventDetailData } from '@/containers/eventDetail/hooks/getEventDetailData';
import { pageMetadata, toDescription } from '@/lib/seo/metadata';

export const revalidate = 1800;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const { event } = await getEventDetailData(params.id);
  if (!event) return { title: 'Event not found', robots: { index: false, follow: true } };
  return pageMetadata({
    title: event.title,
    description: toDescription(
      event.description,
      `${event.title}${event.location ? ` in ${event.location}` : ''} — on Sinnapi.`,
    ),
    path: `/events/${event.id}`,
    og: { kind: 'event', id: event.id },
    ogAlt: event.title,
    ogType: 'article',
  });
}

export { default } from '@/containers/eventDetail';
