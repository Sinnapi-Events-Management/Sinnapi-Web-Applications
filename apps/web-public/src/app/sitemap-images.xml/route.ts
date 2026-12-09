import { SITE } from '@/lib/config/site';
import { getVendorImageSitemapRows } from '@/lib/queries';
import { IS_INDEXABLE } from '@/lib/seo/config';

/**
 * `/sitemap-images.xml` — vendors' real portfolio photos, attached to the
 * profile page each appears on, so they can be found in image search (where
 * couples actually shop for décor, cakes and venues).
 *
 * Hand-built because Next 14's `sitemap.ts` has no image extension. Listed in
 * robots.txt beside the main sitemap.
 */
export const revalidate = 3600;

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export async function GET() {
  const rows = IS_INDEXABLE ? await getVendorImageSitemapRows() : [];

  const urls = rows
    .map((vendor) => {
      const images = vendor.images
        .map(
          (image) =>
            `    <image:image><image:loc>${escapeXml(image.url)}</image:loc></image:image>`,
        )
        .join('\n');
      return `  <url>\n    <loc>${escapeXml(`${SITE.url}/vendors/${vendor.slug}`)}</loc>\n${images}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
