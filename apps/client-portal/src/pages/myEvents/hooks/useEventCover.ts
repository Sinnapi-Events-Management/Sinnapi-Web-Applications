import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useProfileImageUpload } from '@sinnapi/ui/profile';
import { useAuth } from '@/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { PUBLIC_MEDIA_BUCKET, publicMediaStorage } from '@/lib/profileImage';
import type { MyEventModel } from '@/lib/types';
import { invalidateEventCaches } from './eventCaches';

const MESSAGES = {
  updated: 'Cover photo updated.',
  removed: 'Cover photo removed.',
};

/**
 * An event's cover photo, on `events.cover_image_url`.
 *
 * Built on the same upload kit as profile photos and logos: validate, shrink in
 * the browser, upload, point the row at it, then delete what it replaced, in
 * the order that never strands the current image. `contain` keeps the photo's
 * own shape (a venue shot is wide) instead of cropping it square; the card
 * crops it to its band with `object-fit`.
 *
 * Objects land in `public-media` under the client's own id, which is what that
 * bucket's owner-write policy already allows, so no new bucket or policy.
 */
export function useEventCover(event: MyEventModel) {
  const qc = useQueryClient();
  const { user } = useAuth();

  const commit = useCallback(
    async (url: string | null) => {
      const { error } = await supabase
        .from('events')
        .update({ cover_image_url: url })
        .eq('id', event.id);
      if (error) throw new Error(error.message);
      invalidateEventCaches(qc);
    },
    [event.id, qc],
  );

  return useProfileImageUpload({
    target: {
      bucket: PUBLIC_MEDIA_BUCKET,
      ownerId: user?.id ?? null,
      slug: `event-${event.id}-cover`,
      currentUrl: event.cover_image_url,
    },
    storage: publicMediaStorage,
    commit,
    messages: MESSAGES,
    fit: 'contain',
  });
}
