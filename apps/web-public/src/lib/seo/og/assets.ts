import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { OG_PHOTO_SIZE } from './layout';
import { OG_PHOTOS, type OgPhotoKey } from './pages';

/**
 * Everything the OG renderer reads from disk or the network, normalised into
 * what satori can draw.
 *
 * satori decodes PNG, JPEG and SVG only — and every photo this site owns is
 * WebP (the static set in `public/images`, and every vendor upload, which the
 * portals encode to WebP). So each image goes through sharp first: cropped to
 * the card (attention-weighted, so a face or a cake beats empty lawn) and
 * re-encoded as JPEG, or as PNG for logos, which need their transparency.
 *
 * Disk paths are `process.cwd()`-relative literals so the server bundle's file
 * tracing ships the files with the function.
 */

const ROOT = process.cwd();
const FONT_DIR = join(ROOT, 'assets', 'og');
const PUBLIC_DIR = join(ROOT, 'public');

/** One-off reads are memoised per server instance; the files never change at runtime. */
const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!memo.has(key)) {
    memo.set(
      key,
      load().catch((error) => {
        memo.delete(key);
        throw error;
      }),
    );
  }
  return memo.get(key) as Promise<T>;
}

export type OgFont = { name: string; data: ArrayBuffer; weight: 500 | 600; style: 'normal' };

export function loadFonts(): Promise<OgFont[]> {
  return once('fonts', async () => {
    const [regular, semibold] = await Promise.all([
      readFile(join(FONT_DIR, 'cormorant-garamond-500.ttf')),
      readFile(join(FONT_DIR, 'cormorant-garamond-600.ttf')),
    ]);
    const toArrayBuffer = (b: Buffer) =>
      b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    return [
      { name: 'Cormorant', data: toArrayBuffer(regular), weight: 500, style: 'normal' },
      { name: 'Cormorant', data: toArrayBuffer(semibold), weight: 600, style: 'normal' },
    ];
  });
}

const dataUri = (mime: string, buf: Buffer) => `data:${mime};base64,${buf.toString('base64')}`;

/** Crops any image buffer to the card's photo pane and returns a JPEG data URI. */
async function toCardPhoto(input: Buffer): Promise<string> {
  const out = await sharp(input)
    .rotate()
    .resize(OG_PHOTO_SIZE.width, OG_PHOTO_SIZE.height, {
      fit: 'cover',
      position: sharp.strategy.attention,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return dataUri('image/jpeg', out);
}

/** One of Sinnapi's own photographs from `public/images`, cropped to the card. */
export function loadLocalPhoto(key: OgPhotoKey): Promise<string> {
  return once(`photo:${key}`, async () =>
    toCardPhoto(await readFile(join(PUBLIC_DIR, 'images', OG_PHOTOS[key]))),
  );
}

/** The white Sinnapi logo, for the dark card. */
export function loadSinnapiLogo(): Promise<string> {
  return once('logo', async () => {
    const out = await sharp(await readFile(join(PUBLIC_DIR, 'logo-light.png')))
      .resize({ height: 160 })
      .png()
      .toBuffer();
    return dataUri('image/png', out);
  });
}

/** This app's own Supabase host, in case it is served from a custom domain. */
function configuredSupabaseHost(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname;
  } catch {
    return null;
  }
}

/**
 * Hosts a remote image may come from: public Supabase Storage objects (vendor
 * uploads and event covers — some legacy media lives in a different Supabase
 * project from the one this app reads, so any `*.supabase.co` public object is
 * accepted) and the category photography on Unsplash. Anything else is
 * refused, so a URL in a database row cannot turn the OG route into a fetcher
 * for arbitrary or internal addresses.
 */
function isAllowedRemote(url: URL): boolean {
  if (url.protocol !== 'https:') return false;
  if (url.hostname === 'images.unsplash.com') return true;
  const isSupabase =
    url.hostname.endsWith('.supabase.co') || url.hostname === configuredSupabaseHost();
  return isSupabase && url.pathname.startsWith('/storage/v1/object/public/');
}

const MAX_REMOTE_BYTES = 15 * 1024 * 1024;

async function fetchRemote(src: string): Promise<Buffer | null> {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (!isAllowedRemote(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
    if (!res.ok) return null;
    const length = Number(res.headers.get('content-length') ?? 0);
    if (length > MAX_REMOTE_BYTES) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.byteLength > MAX_REMOTE_BYTES ? null : buf;
  } catch {
    return null;
  }
}

/** A remote photo cropped to the card, or `null` when it cannot be used. */
export async function loadRemotePhoto(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  const buf = await fetchRemote(src);
  if (!buf) return null;
  try {
    return await toCardPhoto(buf);
  } catch {
    return null;
  }
}

/**
 * A vendor's business logo, kept whole (never cropped — see the logo rules in
 * the portals) and fitted into a box, transparency preserved.
 */
export async function loadRemoteLogo(
  src: string | null | undefined,
  box = 220,
): Promise<string | null> {
  if (!src) return null;
  const buf = await fetchRemote(src);
  if (!buf) return null;
  try {
    const out = await sharp(buf)
      .rotate()
      .resize(box, box, { fit: 'inside', withoutEnlargement: false })
      .png()
      .toBuffer();
    return dataUri('image/png', out);
  } catch {
    return null;
  }
}

/** Satori draws PNG; the shared card is a photograph, so ship it as a JPEG. */
export async function pngToJpeg(png: ArrayBuffer): Promise<Buffer> {
  return sharp(Buffer.from(png)).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
