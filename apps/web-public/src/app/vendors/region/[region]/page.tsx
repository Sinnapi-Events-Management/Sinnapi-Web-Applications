import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVICE_REGIONS, titleize } from '@/lib/config/site';
import { getServiceRegions } from '@/lib/queries';
import { vendorsInRegion } from '@/lib/seo/config';
import { pageMetadata } from '@/lib/seo/metadata';

export const revalidate = 900;
export const dynamicParams = true;

export function generateStaticParams() {
  return SERVICE_REGIONS.map((region) => ({ region }));
}

/** Same rule as categories: an unknown region is a 404, not an empty landing page. */
async function resolveRegion(key: string): Promise<string> {
  const regions = await getServiceRegions();
  const name = regions.find((r) => r.key === key)?.name;
  if (name) return name;
  if (regions.length === 0 && SERVICE_REGIONS.includes(key)) return titleize(key);
  notFound();
}

export async function generateMetadata({
  params,
}: {
  params: { region: string };
}): Promise<Metadata> {
  const name = await resolveRegion(params.region);
  return pageMetadata({
    title: vendorsInRegion(name),
    description: `Find verified event vendors serving ${name} on Sinnapi — photographers, caterers, venues, decorators and more. Compare work, packages and reviews.`,
    path: `/vendors/region/${params.region}`,
    og: { kind: 'region', id: params.region },
  });
}

export { default } from '@/containers/vendorsByRegion';
