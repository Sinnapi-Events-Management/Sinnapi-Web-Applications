import { SITE } from '@/lib/config/site';
import { IS_INDEXABLE } from './config';

/**
 * IndexNow: tells Bing (and, through the shared endpoint, Yandex, Seznam, Naver
 * and Yep) that URLs changed, instead of waiting to be recrawled. Bing's index
 * also feeds ChatGPT search and Copilot, which is why this matters for answer
 * engines too. Google does not participate.
 *
 * The key is `INDEXNOW_KEY` (server-only; 8–128 characters of a–z, A–Z, 0–9
 * and `-`). Ownership is proven by `/indexnow-key.txt` serving the same value.
 */

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;
/** The protocol's per-request ceiling. */
const MAX_URLS = 10000;

export function getIndexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  return key && KEY_PATTERN.test(key) ? key : null;
}

export type IndexNowResult =
  | { ok: true; submitted: number; status: number }
  | { ok: false; reason: string; status?: number };

/** Submits absolute or root-relative URLs on this site. Off-site URLs are dropped. */
export async function submitToIndexNow(urls: string[]): Promise<IndexNowResult> {
  const key = getIndexNowKey();
  if (!key) return { ok: false, reason: 'INDEXNOW_KEY is not set or invalid' };
  if (!IS_INDEXABLE) return { ok: false, reason: 'this deployment is not indexable' };

  const host = new URL(SITE.url).host;
  const urlList = [
    ...new Set(
      urls
        .map((u) => {
          try {
            return new URL(u, SITE.url);
          } catch {
            return null;
          }
        })
        .filter((u): u is URL => u !== null && u.host === host)
        .map((u) => u.toString()),
    ),
  ].slice(0, MAX_URLS);
  if (urlList.length === 0) return { ok: false, reason: 'no URLs on this host' };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `${SITE.url}/indexnow-key.txt`, urlList }),
    signal: AbortSignal.timeout(10000),
  });
  // 200 = accepted, 202 = accepted pending key validation.
  return res.ok
    ? { ok: true, submitted: urlList.length, status: res.status }
    : { ok: false, reason: `IndexNow responded ${res.status}`, status: res.status };
}
