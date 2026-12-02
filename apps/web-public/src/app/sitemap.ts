import type { MetadataRoute } from 'next';
import { getAllVendorSlugs, getEvents, getServiceCategoryOptions } from '@/lib/queries';
import { SITE, VENDOR_CATEGORIES, SERVICE_REGIONS } from '@/lib/config/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url;
  const now = new Date();

  const staticRoutes = [
    '',
    '/vendors',
    '/offers',
    '/events',
    // /mission, /vision and /story 308 to /about — redirects don't belong in a sitemap.
    '/about',
    '/how-it-works',
    '/pricing',
    '/faq',
    '/contact',
    '/apply',
    '/terms',
    '/privacy',
    '/escrow-policy',
    '/vendor-terms',
  ].map((p) => ({
    url: `${base}${p}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));

  // Every active category from the database (production has ~58); the
  // hardcoded list is only a fallback for when the database is unreachable.
  const dbCategories = (await getServiceCategoryOptions()).map((c) => c.key);
  const categoryKeys = dbCategories.length > 0 ? dbCategories : [...VENDOR_CATEGORIES];

  const categoryRoutes = categoryKeys.map((c) => ({
    url: `${base}/vendors/category/${encodeURIComponent(c)}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  // The filtered offers pages, which are the ones that rank for "<category>
  // offers". Daily rather than weekly: their content is defined by what is live
  // today, and a weekly crawl of a page about deadlines is a weekly crawl of
  // stale claims.
  const offerCategoryRoutes = categoryKeys.map((c) => ({
    url: `${base}/offers?category=${encodeURIComponent(c)}`,
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority: 0.6,
  }));
  const regionRoutes = SERVICE_REGIONS.map((r) => ({
    url: `${base}/vendors/region/${r}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  const [slugs, events] = await Promise.all([getAllVendorSlugs(), getEvents(200)]);
  const vendorRoutes = slugs.map((s) => ({
    url: `${base}/vendors/${s}`,
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));
  const eventRoutes = events.map((e) => ({
    url: `${base}/events/${e.id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.5,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...offerCategoryRoutes,
    ...regionRoutes,
    ...vendorRoutes,
    ...eventRoutes,
  ];
}
