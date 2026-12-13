import { notFound } from 'next/navigation';
import {
  getVendorBySlug,
  getVendorMedia,
  getVendorReviews,
  getVendors,
  getAllVendorSlugs,
  getVendorPackages,
  getVendorPackageOffers,
  getVendorOffers,
  getVendorPartner,
} from '@/lib/queries';
import { MOCK_VENDORS } from '@/containers/vendors/data/mockVendors';
import { findMockVendorDetail, mockVendorMedia, mockVendorReviews } from '../data/mockVendorDetail';
import { ALLOW_MOCK_DATA } from '@/lib/config/site';
import { pickRelatedVendors } from './pickRelatedVendors';

/** Single vendor for SEO/metadata — live first, then (development only) the mock fallback. */
export async function getVendorBySlugData(slug: string) {
  const live = await getVendorBySlug(slug);
  if (live || !ALLOW_MOCK_DATA) return live;
  return findMockVendorDetail(slug);
}

/** Slugs for static generation — live first, then the mock slugs in development. */
export async function getAllVendorSlugsData() {
  const live = await getAllVendorSlugs();
  if (live.length > 0 || !ALLOW_MOCK_DATA) return live;
  return MOCK_VENDORS.map((vendor) => vendor.slug);
}

/**
 * Resolves a single vendor plus its media, reviews and a few related vendors for
 * the detail page. Tries the live table first; while it's empty (development) it
 * falls back to the same mock dataset the listing uses, so any card opens a
 * populated page and the switch to real data needs no change here. Related
 * vendors are drawn from the same source the vendor came from to keep the rail
 * coherent.
 */
export async function getVendorDetailData(slug: string) {
  const liveVendor = await getVendorBySlug(slug);
  if (liveVendor) {
    // All seven in parallel. They are independent reads and this runs inside the
    // visitor's time-to-first-byte — the two offer reads were added here rather
    // than inside the packages section for exactly that reason.
    const [media, reviews, pool, packages, packageOffers, offers, partner] = await Promise.all([
      getVendorMedia(liveVendor.id),
      getVendorReviews(liveVendor.id),
      getVendors(),
      getVendorPackages(liveVendor.id),
      getVendorPackageOffers(liveVendor.id),
      getVendorOffers(liveVendor.id),
      getVendorPartner(liveVendor.id),
    ]);
    return {
      vendor: liveVendor,
      media,
      reviews,
      packages,
      packageOffers,
      offers,
      partner,
      related: pickRelatedVendors(pool, liveVendor),
    };
  }

  // Production never invents a vendor: see `ALLOW_MOCK_DATA`.
  const mockVendor = ALLOW_MOCK_DATA ? findMockVendorDetail(slug) : null;
  if (!mockVendor) notFound();

  // No mock packages and no mock offers, deliberately. A price is the one thing
  // on this page that must never be invented — a synthesised gallery is
  // obviously filler, a synthesised "UGX 1,350,000" is not, and a synthesised
  // "20% off, ends Friday" is a false claim with a deadline on it.
  return {
    vendor: mockVendor,
    media: mockVendorMedia(mockVendor),
    reviews: mockVendorReviews(mockVendor),
    packages: [],
    packageOffers: [],
    offers: [],
    partner: null,
    related: pickRelatedVendors(MOCK_VENDORS, mockVendor),
  };
}
