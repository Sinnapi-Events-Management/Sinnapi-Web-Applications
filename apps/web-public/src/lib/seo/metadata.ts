import type { Metadata } from 'next';
import { SITE } from '@/lib/config/site';
import { OG_SIZE, TWITTER_HANDLE } from './config';
import type { OgPageKey } from './og/pages';

/**
 * What an OG card is drawn for. Static pages are keyed by a registry entry, so
 * the image route only ever renders copy this codebase wrote — never text from
 * a query string, which would let anyone mint "sinnapi.com" images saying
 * anything.
 */
export type OgTarget =
  | { kind: 'page'; key: OgPageKey }
  | { kind: 'vendor'; id: string }
  | { kind: 'event'; id: string }
  | { kind: 'category'; id: string }
  | { kind: 'region'; id: string };

/** Root-relative URL of the generated 1200×630 card for a target. */
export function ogImagePath(target: OgTarget): string {
  const id = target.kind === 'page' ? target.key : target.id;
  return `/og/${target.kind}/${encodeURIComponent(id)}`;
}

export type PageMetadataInput = {
  /** Page title; the root template appends "· Sinnapi". */
  title: string;
  /** 120–160 characters reads best in results and answer-engine citations. */
  description: string;
  /** Root-relative canonical path, e.g. `/vendors`. */
  path: string;
  /** Which generated card to use. */
  og: OgTarget;
  /** Alt text for the card — what the image shows, for screen readers and AI. */
  ogAlt?: string;
  ogType?: 'website' | 'profile' | 'article';
  /** Overrides the share title only (social cards can be punchier than <title>). */
  shareTitle?: string;
  /** For pages that exist but must stay out of the index. */
  noindex?: boolean;
  /** Title used verbatim, skipping the "· Sinnapi" template (the home page). */
  absoluteTitle?: boolean;
};

/**
 * Builds a page's complete metadata: title, description, canonical, Open Graph
 * and the X/Twitter card.
 *
 * Every page goes through here because Next.js merges `openGraph` and `twitter`
 * *shallowly*: a page that sets `openGraph: { title }` silently drops the
 * layout's `siteName`, `type` and image, and a page that sets nothing inherits
 * the layout's `og:url` — which pointed every shared link at the home page.
 * Building the whole object per page is the only way both are always right.
 */
export function pageMetadata({
  title,
  description,
  path,
  og,
  ogAlt,
  ogType = 'website',
  shareTitle,
  noindex,
  absoluteTitle,
}: PageMetadataInput): Metadata {
  const fullShareTitle = shareTitle ?? (absoluteTitle ? title : `${title} · ${SITE.name}`);
  const image = {
    url: ogImagePath(og),
    width: OG_SIZE.width,
    height: OG_SIZE.height,
    alt: ogAlt ?? fullShareTitle,
    type: 'image/jpeg',
  };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: ogType,
      siteName: SITE.name,
      locale: 'en_US',
      url: path,
      title: fullShareTitle,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      site: TWITTER_HANDLE,
      title: fullShareTitle,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Trims prose to a meta-description length on a word boundary. */
export function toDescription(
  text: string | null | undefined,
  fallback: string,
  max = 158,
): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[,.;:\s]+$/, '')}…`;
}
