import type { DraftMedia, PostingStatus } from '../types';

/**
 * What the composer accepts, checked in the browser so people hear about a
 * problem before a long upload. The server checks again against the stored
 * file (`create_post`), so nothing here is the security boundary.
 */
export const POST_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const POST_VIDEO_TYPES = ['video/mp4', 'video/webm'];
export const POST_MEDIA_ACCEPT = [...POST_IMAGE_TYPES, ...POST_VIDEO_TYPES].join(',');
export const POST_MAX_MEDIA = 10;
export const POST_MAX_BODY = 2000;
export const COMMENT_MAX_BODY = 1000;

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

export function extensionFor(mime: string): string | null {
  return EXT[mime] ?? null;
}

type Limits = Pick<PostingStatus, 'max_image_bytes' | 'max_video_bytes' | 'max_video_seconds'>;

export const DEFAULT_MEDIA_LIMITS: Limits = {
  max_image_bytes: 10 * 1024 * 1024,
  max_video_bytes: 100 * 1024 * 1024,
  max_video_seconds: 90,
};

/** Why a chosen file cannot be added, or null when it can. */
export function mediaProblem(
  file: File,
  duration: number | null,
  limits: Limits = DEFAULT_MEDIA_LIMITS,
): string | null {
  if (POST_IMAGE_TYPES.includes(file.type)) {
    if (file.size > limits.max_image_bytes)
      return `“${file.name}” is larger than ${mb(limits.max_image_bytes)} MB.`;
    return null;
  }
  if (POST_VIDEO_TYPES.includes(file.type)) {
    if (file.size > limits.max_video_bytes)
      return `“${file.name}” is larger than ${mb(limits.max_video_bytes)} MB.`;
    if (duration == null)
      return `We could not read the length of “${file.name}”. Try another video.`;
    if (duration > limits.max_video_seconds)
      return `“${file.name}” is longer than ${limits.max_video_seconds} seconds.`;
    return null;
  }
  if (file.type === 'video/quicktime')
    return `“${file.name}” is a .mov video. Please save it as MP4 first (most phones can share as MP4).`;
  return `“${file.name}” is not a JPG, PNG, WebP photo or an MP4/WebM video.`;
}

function mb(bytes: number): number {
  return Math.round(bytes / (1024 * 1024));
}

/** Read a video's length and size from its metadata. */
export function readVideoMeta(
  url: string,
): Promise<{ duration: number | null; width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const done = (value: {
      duration: number | null;
      width: number | null;
      height: number | null;
    }) => {
      video.removeAttribute('src');
      video.load();
      resolve(value);
    };
    video.onloadedmetadata = () =>
      done({
        duration: Number.isFinite(video.duration) ? video.duration : null,
        width: video.videoWidth || null,
        height: video.videoHeight || null,
      });
    video.onerror = () => done({ duration: null, width: null, height: null });
    video.src = url;
  });
}

export function readImageMeta(
  url: string,
): Promise<{ width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth || null, height: img.naturalHeight || null });
    img.onerror = () => resolve({ width: null, height: null });
    img.src = url;
  });
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null) return '';
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function draftKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export type { DraftMedia };
