import { timingSafeEqual } from 'node:crypto';
import sitemap from '@/app/sitemap';
import { submitToIndexNow } from '@/lib/seo/indexnow';

/**
 * `POST /api/indexnow` — push changed URLs to IndexNow.
 *
 *   Authorization: Bearer <INDEXNOW_SUBMIT_SECRET>
 *   { "paths": ["/vendors/some-slug", "/events/<id>"] }   specific pages
 *   { "all": true }                                       everything in the sitemap
 *
 * Meant for a database webhook (vendor or event published/updated) or a deploy
 * step. Refuses every request while the secret is unset.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function authorised(request: Request): boolean {
  const secret = process.env.INDEXNOW_SUBMIT_SECRET;
  if (!secret) return false;
  const given = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorised(request)) return Response.json({ error: 'unauthorised' }, { status: 401 });

  let body: { paths?: unknown; all?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'expected a JSON body' }, { status: 400 });
  }

  const urls =
    body.all === true
      ? (await sitemap()).map((entry) => entry.url)
      : Array.isArray(body.paths)
        ? body.paths.filter((p): p is string => typeof p === 'string')
        : [];
  if (urls.length === 0) {
    return Response.json({ error: 'give "paths" (string[]) or "all": true' }, { status: 400 });
  }

  const result = await submitToIndexNow(urls);
  return Response.json(result, { status: result.ok ? 200 : result.status ? 502 : 503 });
}
