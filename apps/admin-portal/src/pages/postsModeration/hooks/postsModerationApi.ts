import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  CommentFilter,
  ModerationAccount,
  ModerationTerm,
  PostCase,
  PostFilter,
  PostingRestriction,
  QueueCounts,
  QueuedComment,
  QueuedPost,
  RestrictionScope,
} from '../schema';

/**
 * The moderation console's reads and writes, over the admin RPCs in
 * supabase/migrations/20261210000003_posts_moderation.sql. Admin-only, so
 * they live with the page rather than in the shared posts kit.
 */

const PAGE = 25;

export const moderationKeys = {
  all: ['posts-moderation'] as const,
  counts: () => ['posts-moderation', 'counts'] as const,
  posts: (filter: PostFilter, search: string) =>
    ['posts-moderation', 'posts', filter, search] as const,
  post: (id: string) => ['posts-moderation', 'post', id] as const,
  comments: (filter: CommentFilter) => ['posts-moderation', 'comments', filter] as const,
  restrictions: () => ['posts-moderation', 'restrictions'] as const,
  terms: () => ['posts-moderation', 'terms'] as const,
};

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw error;
  return data as T;
}

type Cursor = { at: string; id: string } | null;

/** Tab and nav-badge counts. Polled: reports arrive while the page is open. */
export function useQueueCounts(enabled = true) {
  return useQuery({
    queryKey: moderationKeys.counts(),
    enabled,
    refetchInterval: 60_000,
    queryFn: () => rpc<QueueCounts>('admin_posts_queue_counts'),
  });
}

export function useQueuedPosts(filter: PostFilter, search: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: moderationKeys.posts(filter, search),
    enabled,
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam }) =>
      rpc<QueuedPost[]>('admin_list_posts', {
        p_filter: filter,
        p_search: search || null,
        p_cursor_at: pageParam?.at ?? null,
        p_cursor_id: pageParam?.id ?? null,
        p_limit: PAGE,
      }),
    getNextPageParam: (page) => {
      if (!page || page.length < PAGE) return undefined;
      const last = page[page.length - 1].post;
      return { at: last.created_at, id: last.id };
    },
  });
}

export function usePostCase(id: string | null) {
  return useQuery({
    queryKey: moderationKeys.post(id ?? ''),
    enabled: !!id,
    queryFn: () => rpc<PostCase>('admin_get_post', { p_post_id: id }),
  });
}

export function useQueuedComments(filter: CommentFilter, enabled = true) {
  return useInfiniteQuery({
    queryKey: moderationKeys.comments(filter),
    enabled,
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam }) =>
      rpc<QueuedComment[]>('admin_list_post_comments', {
        p_filter: filter,
        p_cursor_at: pageParam?.at ?? null,
        p_cursor_id: pageParam?.id ?? null,
        p_limit: PAGE,
      }),
    getNextPageParam: (page) => {
      if (!page || page.length < PAGE) return undefined;
      const last = page[page.length - 1].comment;
      return { at: last.created_at, id: last.id };
    },
  });
}

export function useRestrictions(enabled = true) {
  return useQuery({
    queryKey: moderationKeys.restrictions(),
    enabled,
    queryFn: () =>
      rpc<PostingRestriction[]>('admin_list_posting_restrictions', { p_active_only: true }),
  });
}

export function useTerms(enabled = true) {
  return useQuery({
    queryKey: moderationKeys.terms(),
    enabled,
    queryFn: () => rpc<ModerationTerm[]>('admin_list_moderation_terms'),
  });
}

/** Every decision changes several lists and the counts, so all of them refetch. */
function useRefreshAll() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: moderationKeys.all });
    // Members' feeds in this tab (the "Post as Sinnapi" composer) too.
    void qc.invalidateQueries({ queryKey: ['posts'] });
  };
}

export function useReviewPost() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { postId: string; decision: 'publish' | 'remove'; reason?: string }) =>
      rpc('admin_review_post', {
        p_post_id: input.postId,
        p_decision: input.decision,
        p_reason: input.reason ?? null,
      }),
    onSuccess: refresh,
  });
}

export function useReviewComment() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { commentId: string; decision: 'publish' | 'remove'; reason?: string }) =>
      rpc('admin_review_post_comment', {
        p_comment_id: input.commentId,
        p_decision: input.decision,
        p_reason: input.reason ?? null,
      }),
    onSuccess: refresh,
  });
}

export function useRestrictPosting() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: {
      profileId: string;
      scope: RestrictionScope;
      days: number | null;
      reason: string;
    }) =>
      rpc<ModerationAccount>('admin_restrict_posting', {
        p_profile_id: input.profileId,
        p_scope: input.scope,
        p_days: input.days,
        p_reason: input.reason,
      }),
    onSuccess: refresh,
  });
}

export function useLiftRestriction() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (restrictionId: string) =>
      rpc('admin_lift_posting_restriction', { p_restriction_id: restrictionId }),
    onSuccess: refresh,
  });
}

export function useAddTerm() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { term: string; kind: ModerationTerm['kind'] }) =>
      rpc('admin_add_moderation_term', { p_term: input.term, p_kind: input.kind }),
    onSuccess: refresh,
  });
}

export function useRemoveTerm() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) => rpc('admin_remove_moderation_term', { p_id: id }),
    onSuccess: refresh,
  });
}
