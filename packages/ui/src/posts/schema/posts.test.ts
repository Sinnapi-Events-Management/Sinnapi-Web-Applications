import { describe, expect, it } from 'vitest';
import { countLabel, heldExplanation, initials, shortTime } from './copy';
import { extensionFor, formatDuration, mediaProblem } from './media';
import { postNotificationTarget } from './notificationTarget';
import type { PostAuthor } from '../types';

const file = (name: string, type: string, size: number) => ({ name, type, size }) as File;
const MB = 1024 * 1024;

describe('mediaProblem', () => {
  it('accepts a photo and a short MP4', () => {
    expect(mediaProblem(file('a.jpg', 'image/jpeg', 2 * MB), null)).toBeNull();
    expect(mediaProblem(file('v.mp4', 'video/mp4', 20 * MB), 45)).toBeNull();
  });

  it('refuses a video over 90 seconds or 100 MB', () => {
    expect(mediaProblem(file('v.mp4', 'video/mp4', 20 * MB), 91)).toMatch(/90 seconds/);
    expect(mediaProblem(file('v.mp4', 'video/mp4', 101 * MB), 30)).toMatch(/100 MB/);
  });

  it('asks again when a video length cannot be read', () => {
    expect(mediaProblem(file('v.webm', 'video/webm', MB), null)).toMatch(/could not read/);
  });

  it('explains how to fix an iPhone .mov', () => {
    expect(mediaProblem(file('IMG_1.mov', 'video/quicktime', MB), 10)).toMatch(/MP4/);
  });

  it('refuses other files', () => {
    expect(mediaProblem(file('x.gif', 'image/gif', MB), null)).toMatch(/not a JPG/);
  });
});

describe('media helpers', () => {
  it('maps mime types to extensions', () => {
    expect(extensionFor('image/webp')).toBe('webp');
    expect(extensionFor('application/pdf')).toBeNull();
  });

  it('formats durations as m:ss', () => {
    expect(formatDuration(48)).toBe('0:48');
    expect(formatDuration(90)).toBe('1:30');
    expect(formatDuration(null)).toBe('');
  });
});

describe('copy helpers', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  it('gives short relative times', () => {
    expect(shortTime('2026-12-10T11:59:30Z', now)).toBe('now');
    expect(shortTime('2026-12-10T11:15:00Z', now)).toBe('45m');
    expect(shortTime('2026-12-10T09:00:00Z', now)).toBe('3h');
    expect(shortTime('2026-12-08T12:00:00Z', now)).toBe('2d');
    expect(shortTime(null, now)).toBe('');
  });

  it('pluralises counts', () => {
    expect(countLabel(1, 'follower')).toBe('1 follower');
    expect(countLabel(1200, 'follower')).toMatch(/^1,200 followers$/);
  });

  it('makes initials', () => {
    expect(initials('Malaika Moments')).toBe('MM');
  });

  it('explains why a post is held', () => {
    expect(heldExplanation(['contact_details']).length).toBeGreaterThan(10);
  });
});

describe('postNotificationTarget', () => {
  const links = {
    feed: '/posts',
    post: (id: string) => `/posts/${id}`,
    author: (a: PostAuthor) =>
      a.kind === 'vendor' ? `/posts/businesses/${a.id}` : `/posts/people/${a.id}`,
  };

  it('opens the post, or its comments for a comment', () => {
    expect(postNotificationTarget({ post_id: 'p1' }, links).path).toBe('/posts/p1');
    expect(postNotificationTarget({ post_id: 'p1', comment_id: 'c1' }, links).path).toBe(
      '/posts/p1#comments',
    );
  });

  it('opens the Followers tab for a new follower', () => {
    expect(
      postNotificationTarget({ follow_target_kind: 'vendor', follow_target_id: 'v1' }, links).path,
    ).toBe('/posts/businesses/v1?tab=followers');
    expect(
      postNotificationTarget({ follow_target_kind: 'person', follow_target_id: 'u1' }, links).path,
    ).toBe('/posts/people/u1?tab=followers');
  });

  it('falls back to the feed', () => {
    expect(postNotificationTarget(null, links).path).toBe('/posts');
  });
});
