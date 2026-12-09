import type { MetadataRoute } from 'next';
import {
  getEventSitemapRows,
  getServiceCategoryOptions,
  getServiceRegions,
  getVendorSitemapRows,
} from '@/lib/queries';
import { SITE, VENDOR_CATEGORIES, SERVICE_REGIONS } from '@/lib/config/site';
import { IS_INDEXABLE } from '@/lib/seo/config';

/** Regenerated hourly: new vendors and events reach crawlers the same day. */
export const revalidate = 3600;

/**
 * Every indexable URL, and only those. A URL belongs here only when its own
 * canonical is itself — no redirects (/mission, /vision, /story), no noindex
 * pages (sign-in, sign-up, the application form, token pages), no filtered
 * directory views that canonicalise elsewhere.
 *
 * `lastModified` is set only where it is true — a vendor's or event's own
 * `updated_at`. Static pages carry none: stamping every URL with the build time
 * is what teaches Google to ignore a site's lastmod altogether. `priority` and
 * `changefreq` are omitted because Google ignores both.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!IS_INDEXABLE) return [];
  const base = SITE.url;
  const at = (path: string) => `${base}${path}`;
  const lastModified = (iso: string | null) => (iso ? new Date(iso) : undefined);

  const staticRoutes = [
    '',
    '/vendors',
    '/offers',
    '/events',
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
    '/client-event-planner-terms',
  ].map((path) => ({ url: at(path) }));

  const [categories, regions, vendors, events] = await Promise.all([
    getServiceCategoryOptions(),
    getServiceRegions(),
    getVendorSitemapRows(),
    getEventSitemapRows(),
  ]);

  // Every active category/region from the database; the hardcoded lists only
  // stand in when the database is unreachable.
  const categoryKeys = categories.length > 0 ? categories.map((c) => c.key) : VENDOR_CATEGORIES;
  const regionKeys = regions.length > 0 ? regions.map((r) => r.key) : SERVICE_REGIONS;

  const categoryRoutes = categoryKeys.map((c) => ({
    url: at(`/vendors/category/${encodeURIComponent(c)}`),
  }));
  // Self-canonical: `/offers?category=x` has its own title and canonical (see
  // the offers page's `generateMetadata`), so it ranks for "<category> offers".
  const offerCategoryRoutes = categoryKeys.map((c) => ({
    url: at(`/offers?category=${encodeURIComponent(c)}`),
  }));
  const regionRoutes = regionKeys.map((r) => ({
    url: at(`/vendors/region/${encodeURIComponent(r)}`),
  }));

  const vendorRoutes = vendors.map((v) => ({
    url: at(`/vendors/${v.key}`),
    lastModified: lastModified(v.updated_at),
  }));
  const eventRoutes = events.map((e) => ({
    url: at(`/events/${e.key}`),
    lastModified: lastModified(e.updated_at),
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
