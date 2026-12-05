import { CONTACT } from '@sinnapi/utils/constants';
import { SITE } from '@/lib/config/site';

/**
 * The one origin search engines and answer engines should know Sinnapi by.
 * The bare domain, not www: `www.sinnapi.com` must 301 here at the host/DNS
 * level, so there is only ever one URL per page.
 */
export const CANONICAL_ORIGIN = 'https://sinnapi.com';

/**
 * Whether this deployment may be indexed at all.
 *
 * Only the deployment whose own origin *is* the canonical one, so a develop or
 * preview build can never compete with production in search results — robots.txt
 * disallows everything and every page carries `noindex` there. A deployment that
 * does answer on the canonical origin can still opt out with
 * `NEXT_PUBLIC_SEO_NOINDEX=true` (e.g. a staging box that reuses prod config).
 */
export const IS_INDEXABLE =
  SITE.url === CANONICAL_ORIGIN && process.env.NEXT_PUBLIC_SEO_NOINDEX !== 'true';

/** Absolute URL on this site for a root-relative path. */
export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (path === '' || path === '/') return SITE.url;
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Twitter/X handle, derived from the one shared social link so they never drift. */
export const TWITTER_HANDLE = `@${CONTACT.social.twitter.split('/').filter(Boolean).pop()}`;

/** Every official profile — `sameAs` on the Organization entity. */
export const SOCIAL_PROFILES: string[] = Object.values(CONTACT.social);

/** The geography the marketplace serves — used by structured data and llms.txt. */
export const PRIMARY_COUNTRY = { name: 'Uganda', code: 'UG' } as const;

/** OG image canvas, the size every major platform crops to without letterboxing. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Stable JSON-LD node ids, so pages can reference the site-wide entities. */
export const SCHEMA_IDS = {
  organization: `${SITE.url}/#organization`,
  website: `${SITE.url}/#website`,
  logo: `${SITE.url}/#logo`,
} as const;

/**
 * "Event vendors in Kampala", but not "…in Nationwide" or "…in International":
 * two service regions are scopes rather than places, and read as such.
 */
export function vendorsInRegion(regionName: string): string {
  const lower = regionName.trim().toLowerCase();
  if (lower === 'nationwide') return 'Event vendors nationwide';
  if (lower === 'international') return 'International event vendors';
  return `Event vendors in ${regionName}`;
}
