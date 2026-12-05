import { buildLlmsFullTxt } from '@/lib/seo/llms';

/** `/llms-full.txt` — see `lib/seo/llms`. Rebuilt hourly from live data. */
export const revalidate = 3600;

export async function GET() {
  return new Response(`${(await buildLlmsFullTxt()).trimEnd()}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
