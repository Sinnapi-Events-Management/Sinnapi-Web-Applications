import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  AdminReview,
  ModerationAction,
  ReviewCase,
  ReviewFilter,
  ReviewQueueCounts,
} from '../schema';

/**
 * The review console's reads and writes, over the admin RPCs in
 * supabase/migrations/20261220000005_review_reports_and_moderation.sql.
 * Admin-only, so they live with the page.
 */

const PAGE = 25;

export const reviewModerationKeys = {
  all: ['reviews-moderation'] as const,
  counts: () => ['reviews-moderation', 'counts'] as const,
  list: (filter: ReviewFilter, search: string) =>
    ['reviews-moderation', 'list', filter, search] as const,
  case: (id: string) => ['reviews-moderation', 'case', id] as const,
};

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw error;
  return data as T;
}

/** Tab counts. Polled: vendors report while the page is open. */
export function useReviewQueueCounts() {
  return useQuery({
    queryKey: reviewModerationKeys.counts(),
    refetchInterval: 60_000,
    queryFn: () => rpc<ReviewQueueCounts>('admin_review_queue_counts'),
  });
}

export function useAdminReviews(filter: ReviewFilter, search: string) {
  return useInfiniteQuery({
    queryKey: reviewModerationKeys.list(filter, search),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      rpc<AdminReview[]>('admin_list_reviews', {
        p_filter: filter,
        p_search: search || null,
        p_limit: PAGE,
        p_offset: pageParam,
      }),
    getNextPageParam: (last, pages) => (last.length < PAGE ? undefined : pages.length * PAGE),
  });
}

/** The full case: reports and history on top of the list row. */
export function useReviewCase(id: string | null) {
  return useQuery({
    queryKey: reviewModerationKeys.case(id ?? ''),
    enabled: !!id,
    queryFn: () => rpc<ReviewCase>('admin_get_review', { p_review_id: id }),
  });
}

export function useModerateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { reviewId: string; action: ModerationAction; note?: string }) =>
      rpc<AdminReview>('moderate_review', {
        p_review_id: input.reviewId,
        p_action: input.action,
        p_note: input.note?.trim() || null,
      }),
    // Every list, every count and the case: a decision moves a review between
    // tabs. The vendor detail page's review list is keyed separately.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: reviewModerationKeys.all });
      qc.invalidateQueries({
        predicate: (q) =>
          typeof q.queryKey[0] === 'string' && q.queryKey[0].startsWith('vendor-reviews:'),
      });
    },
  });
}
