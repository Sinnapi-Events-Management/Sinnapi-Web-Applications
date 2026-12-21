import { useState } from 'react';
import { useUrlTab } from '@sinnapi/ui/router';
import { usePostsContext } from '@sinnapi/ui/posts';
import { useAdmin } from '@/admin/AdminProvider';
import { MODERATION_TABS, TAB_LABEL, type ModerationTab } from '../schema';
import { useQueueCounts } from './postsModerationApi';

/** Tabs, their live counts, the moderator's powers and the "Post as Sinnapi" composer. */
export function usePostsModeration() {
  const { has } = useAdmin();
  const { notify } = usePostsContext();
  const { tab, setTab } = useUrlTab<ModerationTab>(MODERATION_TABS);
  const counts = useQueueCounts();
  const [composing, setComposing] = useState(false);

  const c = counts.data;
  const badge: Partial<Record<ModerationTab, number>> = c
    ? {
        needs_review: c.held_posts + c.hidden_posts,
        reported: c.reported_posts,
        comments: c.held_comments + c.reported_comments,
      }
    : {};
  const tabs = MODERATION_TABS.map((value) => ({
    value,
    label: badge[value] ? `${TAB_LABEL[value]} (${badge[value]})` : TAB_LABEL[value],
  }));

  return {
    tab,
    setTab,
    tabs,
    canRestrict: has('posts.restrict'),
    canPublish: has('posts.publish'),
    composing,
    openComposer: () => setComposing(true),
    closeComposer: () => setComposing(false),
    done: (message: string) => notify.success(message),
  };
}
