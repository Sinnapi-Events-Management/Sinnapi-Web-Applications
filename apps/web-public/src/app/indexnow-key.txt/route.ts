import { getIndexNowKey } from '@/lib/seo/indexnow';

/** The IndexNow ownership file: serves `INDEXNOW_KEY`, 404 when unset. */
export const dynamic = 'force-dynamic';

export function GET() {
  const key = getIndexNowKey();
  if (!key) return new Response('Not found', { status: 404 });
  return new Response(key, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
