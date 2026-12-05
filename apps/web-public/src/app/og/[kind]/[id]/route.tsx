import { ImageResponse } from 'next/og';
import { SERVICE_REGIONS, titleize } from '@/lib/config/site';
import {
  getEventById,
  getServiceCategoryOptions,
  getServiceRegions,
  getVendorBySlug,
  getVendorMedia,
  searchPublicVendors,
} from '@/lib/queries';
import { OG_SIZE, vendorsInRegion } from '@/lib/seo/config';
import OgCard, { type OgCardProps } from '@/lib/seo/og/OgCard';
import {
  loadFonts,
  loadLocalPhoto,
  loadRemoteLogo,
  loadRemotePhoto,
  loadSinnapiLogo,
  pngToJpeg,
} from '@/lib/seo/og/assets';
import { OG_PAGES, isOgPageKey, type OgPhotoKey } from '@/lib/seo/og/pages';

/**
 * `/og/:kind/:id` — the generated 1200×630 share card for every public page.
 *
 *   page/:key        a static page, from the `OG_PAGES` registry
 *   vendor/:slug     the vendor's own portfolio photo behind their logo
 *   event/:id        the event's cover photo
 *   category/:key    a portfolio photo from a vendor in that category
 *   region/:key      a portfolio photo from a vendor in that region
 *
 * Node runtime: the photos are WebP and need sharp (see `lib/seo/og/assets`).
 * Responses are cached for a day at the edge and served stale while they
 * regenerate, so a vendor who swaps their logo sees it in shares within a day
 * without the route ever making a crawler wait.
 */
export const runtime = 'nodejs';
export const revalidate = 86400;

const CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';
const FALLBACK_PHOTO: OgPhotoKey = 'receptionAutumn';

type Card = Omit<OgCardProps, 'photo' | 'sinnapiLogo'> & {
  photo: string | null;
  /** Local photo when `photo` is missing; `null` means leave the pane photo-less. */
  fallbackPhoto?: OgPhotoKey | null;
};

/** First image (not video) in a vendor's portfolio. */
async function firstPortfolioPhoto(vendorId: string): Promise<string | null> {
  const media = await getVendorMedia(vendorId);
  return media.find((m) => m.media_type === 'image' && m.url)?.url ?? null;
}

/** A listing's vendors, or none when the search is unavailable (the card still renders). */
async function listing(filters: { category?: string; region?: string }) {
  try {
    return await searchPublicVendors(filters, { limit: 8 });
  } catch {
    return { vendors: [], total: 0 };
  }
}

/** A real portfolio photo from the first vendors of a listing that have one. */
async function listingPhoto(vendorIds: string[]): Promise<string | null> {
  for (const id of vendorIds.slice(0, 4)) {
    const photo = await loadRemotePhoto(await firstPortfolioPhoto(id));
    if (photo) return photo;
  }
  return null;
}

function formatEventDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Kampala',
  }).format(date);
}

async function buildCard(kind: string, id: string): Promise<Card | null> {
  switch (kind) {
    case 'page': {
      if (!isOgPageKey(id)) return null;
      const page = OG_PAGES[id];
      return {
        eyebrow: page.eyebrow,
        title: page.title,
        photo: null,
        fallbackPhoto: page.photo,
        footer: 'sinnapi.com',
      };
    }

    case 'vendor': {
      const vendor = await getVendorBySlug(id);
      if (!vendor) return null;
      const [photo, badge] = await Promise.all([
        firstPortfolioPhoto(vendor.id).then(loadRemotePhoto),
        loadRemoteLogo(vendor.primary_image_url, 320),
      ]);
      const rating =
        vendor.review_count > 0
          ? `Rated ${Number(vendor.avg_rating).toFixed(1)}/5 from ${vendor.review_count} review${vendor.review_count === 1 ? '' : 's'}`
          : null;
      return {
        eyebrow: vendor.base_city ? `Verified vendor · ${vendor.base_city}` : 'Verified vendor',
        title: vendor.business_name,
        subtitle: rating,
        badge,
        photo,
        // No portfolio photo: the logo fills the pane, or failing that their
        // initial. Never a stock photo — it would pass for the vendor's work.
        fallbackPhoto: null,
        monogram: vendor.business_name.trim().charAt(0).toUpperCase() || null,
        footer: 'sinnapi.com/vendors',
      };
    }

    case 'event': {
      const event = await getEventById(id);
      if (!event) return null;
      const details = [formatEventDate(event.event_date), event.location]
        .filter(Boolean)
        .join(' · ');
      return {
        eyebrow: event.event_type_name ?? 'Event',
        title: event.title,
        subtitle: details || null,
        photo: await loadRemotePhoto(event.cover_image_url),
        fallbackPhoto: 'ceremonyAisle',
        footer: 'sinnapi.com/events',
      };
    }

    case 'category': {
      const categories = await getServiceCategoryOptions();
      const name = categories.find((c) => c.key === id)?.name;
      if (!name) return null;
      const { vendors, total } = await listing({ category: id });
      return {
        eyebrow: 'Verified vendors in Uganda',
        title: name,
        subtitle: total > 0 ? `Compare ${total} vendor${total === 1 ? '' : 's'} on Sinnapi` : null,
        photo: await listingPhoto(vendors.map((v) => v.id)),
        fallbackPhoto: 'ceremonyLawn',
        footer: `sinnapi.com/vendors/category/${id}`,
      };
    }

    case 'region': {
      const regions = await getServiceRegions();
      const name =
        regions.find((r) => r.key === id)?.name ??
        (SERVICE_REGIONS.includes(id) ? titleize(id) : null);
      if (!name) return null;
      const { vendors, total } = await listing({ region: id });
      return {
        eyebrow: 'Verified vendors',
        title: vendorsInRegion(name),
        subtitle: total > 0 ? `Compare ${total} vendor${total === 1 ? '' : 's'} on Sinnapi` : null,
        photo: await listingPhoto(vendors.map((v) => v.id)),
        fallbackPhoto: 'receptionAutumn',
        footer: `sinnapi.com/vendors/region/${id}`,
      };
    }

    default:
      return null;
  }
}

export async function GET(_request: Request, { params }: { params: { kind: string; id: string } }) {
  const id = decodeURIComponent(params.id);
  const card = await buildCard(params.kind, id);
  if (!card) return new Response('Not found', { status: 404 });

  const [fonts, sinnapiLogo, photo] = await Promise.all([
    loadFonts(),
    loadSinnapiLogo(),
    card.photo || card.fallbackPhoto === null
      ? Promise.resolve(card.photo)
      : loadLocalPhoto(card.fallbackPhoto ?? FALLBACK_PHOTO),
  ]);

  const png = await new ImageResponse(
    <OgCard {...card} photo={photo} sinnapiLogo={sinnapiLogo} />,
    { ...OG_SIZE, fonts },
  ).arrayBuffer();

  // JPEG, not PNG: a photographic PNG at this size is ~1 MB, and WhatsApp
  // drops link previews whose image is much over 300 KB.
  const jpeg = await pngToJpeg(png);
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': CACHE_CONTROL },
  });
}
