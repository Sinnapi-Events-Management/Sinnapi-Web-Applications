import type { Metadata } from 'next';
import {
  getVendorBySlugData,
  getAllVendorSlugsData,
} from '@/containers/vendorDetail/utils/getVendorDetailData';
import { pageMetadata, toDescription } from '@/lib/seo/metadata';

export const revalidate = 600; // ISR + on-demand revalidation on profile changes

export async function generateStaticParams() {
  const slugs = await getAllVendorSlugsData();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const vendor = await getVendorBySlugData(params.slug);
  if (!vendor) return { title: 'Vendor not found', robots: { index: false, follow: true } };

  const where = vendor.base_city ? ` in ${vendor.base_city}` : '';
  const fallback = `${vendor.business_name} — verified event vendor${where} on Sinnapi. See their work, packages and reviews, and request a quote.`;
  return pageMetadata({
    title: vendor.base_city
      ? `${vendor.business_name} — ${vendor.base_city}`
      : vendor.business_name,
    description: toDescription(vendor.biography, fallback),
    shareTitle: vendor.business_name,
    path: `/vendors/${vendor.slug}`,
    og: { kind: 'vendor', id: vendor.slug },
    ogAlt: `${vendor.business_name} on Sinnapi`,
    ogType: 'profile',
  });
}

export { default } from '@/containers/vendorDetail';
