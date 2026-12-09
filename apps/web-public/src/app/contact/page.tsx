import type { Metadata } from 'next';
import ContactContainer from '@/containers/contact';
import { pageMetadata, type PageMetadataInput } from '@/lib/seo/metadata';
import JsonLd from '@/lib/seo/JsonLd';
import { webPageGraph } from '@/lib/seo/schema';

const PAGE = {
  title: 'Contact',
  description:
    'Get in touch with the Sinnapi team in Kampala — questions about vendors, bookings, escrow payments or listing your event business.',
  path: '/contact',
  og: { kind: 'page', key: 'contact' },
} satisfies PageMetadataInput;

export const metadata: Metadata = pageMetadata(PAGE);

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={webPageGraph({
          type: 'ContactPage',
          path: PAGE.path,
          name: PAGE.title,
          description: PAGE.description,
          og: PAGE.og,
          crumbs: [{ name: 'Contact', path: '/contact' }],
        })}
      />
      <ContactContainer />
    </>
  );
}
