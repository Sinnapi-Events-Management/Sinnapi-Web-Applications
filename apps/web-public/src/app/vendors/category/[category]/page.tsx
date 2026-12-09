import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VENDOR_CATEGORIES, titleize } from '@/lib/config/site';
import { getServiceCategoryOptions } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo/metadata';

export const revalidate = 900;
export const dynamicParams = true;

export function generateStaticParams() {
  return VENDOR_CATEGORIES.map((category) => ({ category }));
}

/**
 * The admin's display name ("Decor"), not the URL key ("decorator"). A key the
 * database does not know is a 404 rather than an empty "Xyz vendors" page — a
 * soft 404 Google would otherwise index. When the database is unreachable the
 * hardcoded list stands in, so an outage never 404s a real category.
 */
async function resolveCategory(key: string): Promise<string> {
  const categories = await getServiceCategoryOptions();
  const name = categories.find((c) => c.key === key)?.name;
  if (name) return name;
  if (categories.length === 0 && VENDOR_CATEGORIES.includes(key)) {
    return titleize(key);
  }
  notFound();
}

export async function generateMetadata({
  params,
}: {
  params: { category: string };
}): Promise<Metadata> {
  const name = await resolveCategory(params.category);
  return pageMetadata({
    title: `${name} vendors in Uganda`,
    description: `Compare verified ${name.toLowerCase()} vendors in Uganda on Sinnapi — see real work, packages, prices and reviews, then request a quote. Free to browse.`,
    path: `/vendors/category/${params.category}`,
    og: { kind: 'category', id: params.category },
  });
}

export { default } from '@/containers/vendorsByCategory';
