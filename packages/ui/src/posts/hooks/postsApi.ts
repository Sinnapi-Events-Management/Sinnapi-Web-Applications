'use client';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { POST_MEDIA_BUCKET, usePostsContext, type PostsClient } from '../PostsProvider';
import { draftKey, extensionFor } from '../schema/media';
import type {
  AuthorProfile,
  DraftMedia,
  FeedTab,
  FollowRow,
  Post,
  PostComment,
  PostIdentity,
  PostCategory,
  PostingStatus,
  ReportReason,
  SuggestedBusiness,
} from '../types';

/**
 * Every posts query and mutation, shared by the three portals.
 *
 * ONE POST, MANY CACHES
 * The same post can be on screen in the For you tab, the Following tab, an
 * author page, its own page and inside someone's quote. A like has to change
 * all of them at once, so mutations patch every cached copy (`patchPost`)
 * rather than invalidating and refetching five lists for one heart.
 */

export const FEED_PAGE_SIZE = 15;
const COMMENTS_PAGE_SIZE = 20;

export const postsKeys = {
  all: ['posts'] as const,
  feed: (tab: FeedTab) => ['posts', 'feed', tab] as const,
  // Not under 'feed': the cache patchers treat every 'feed' entry as pages.
  feedHead: (tab: FeedTab) => ['posts', 'feedHead', tab] as const,
  author: (kind: string, id: string | null) => ['posts', 'author', kind, id] as const,
  post: (id: string) => ['posts', 'post', id] as const,
  comments: (postId: string, parentId: string | null) =>
    ['posts', 'comments', postId, parentId] as const,
  status: () => ['posts', 'status'] as const,
  profile: (kind: string, id: string | null) => ['posts', 'profile', kind, id] as const,
  followers: (kind: string, id: string) => ['posts', 'followers', kind, id] as const,
  following: (profileId: string) => ['posts', 'following', profileId] as const,
  blocks: () => ['posts', 'blocks'] as const,
  suggestions: () => ['posts', 'suggestions'] as const,
  categories: () => ['posts', 'categories'] as const,
  signed: (paths: string[]) => ['posts', 'signed', ...paths] as const,
};

export async function callRpc<T>(
  client: PostsClient,
  fn: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = (await client.rpc(fn, args)) as { data: unknown; error: unknown };
  if (error) throw error;
  return data as T;
}

type Cursor = { at: string; id: string } | null;

// ---------------------------------------------------------------------------
// Cache patching
// ---------------------------------------------------------------------------

function patchOne(post: Post, id: string, fn: (p: Post) => Post): Post {
  let next = post.id === id ? fn(post) : post;
  if (next.original && !('unavailable' in next.original) && next.original.id === id) {
    next = { ...next, original: fn(next.original) };
  }
  return next;
}

/** Apply `fn` to every cached copy of post `id`, in every list and detail. */
export function patchPost(qc: QueryClient, id: string, fn: (p: Post) => Post) {
  for (const [key, data] of qc.getQueriesData<unknown>({ queryKey: postsKeys.all })) {
    if (!data) continue;
    const kind = key[1];
    if (kind === 'feed' || kind === 'author') {
      const inf = data as InfiniteData<Post[]>;
      qc.setQueryData<InfiniteData<Post[]>>(key, {
        ...inf,
        pages: inf.pages.map((page) => page.map((p) => patchOne(p, id, fn))),
      });
    } else if (kind === 'post') {
      qc.setQueryData<Post>(key, patchOne(data as Post, id, fn));
    }
  }
}

/** Drop post `id` from every list (deleted, or hidden by a block). */
export function removePost(qc: QueryClient, id: string) {
  for (const [key, data] of qc.getQueriesData<unknown>({ queryKey: postsKeys.all })) {
    if (!data || (key[1] !== 'feed' && key[1] !== 'author')) continue;
    const inf = data as InfiniteData<Post[]>;
    qc.setQueryData<InfiniteData<Post[]>>(key, {
      ...inf,
      pages: inf.pages.map((page) =>
        page.filter((p) => p.id !== id && !(p.kind === 'repost' && p.original?.id === id)),
      ),
    });
  }
}

function prependToFeeds(qc: QueryClient, post: Post) {
  for (const tab of ['for_you', 'following'] as const) {
    const key = postsKeys.feed(tab);
    const inf = qc.getQueryData<InfiniteData<Post[]>>(key);
    if (!inf) continue;
    const [first = [], ...rest] = inf.pages;
    qc.setQueryData<InfiniteData<Post[]>>(key, { ...inf, pages: [[post, ...first], ...rest] });
  }
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

function nextCursor(page: Post[], field: 'published_at' | 'created_at'): Cursor | undefined {
  if (page.length < FEED_PAGE_SIZE) return undefined;
  const last = page[page.length - 1];
  const at = last[field] ?? last.created_at;
  return { at, id: last.id };
}

export function useFeed(tab: FeedTab) {
  const { client } = usePostsContext();
  return useInfiniteQuery({
    queryKey: postsKeys.feed(tab),
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam }) =>
      callRpc<Post[]>(client, 'list_feed', {
        p_tab: tab,
        p_before_at: pageParam?.at ?? null,
        p_before_id: pageParam?.id ?? null,
        p_limit: FEED_PAGE_SIZE,
      }),
    getNextPageParam: (page) => nextCursor(page ?? [], 'published_at'),
  });
}

/**
 * The newest post in a tab, checked once a minute while the page is in view.
 * Cheaper than a realtime channel on `posts` (whose rows RLS would filter per
 * viewer), and a minute's delay is fine for a "New posts" pill.
 */
export function useFeedHead(tab: FeedTab, enabled = true) {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.feedHead(tab),
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 0,
    queryFn: async () =>
      (await callRpc<Post[]>(client, 'list_feed', { p_tab: tab, p_limit: 1 }))[0] ?? null,
  });
}

export function useAuthorPosts(kind: string, id: string | null, enabled = true) {
  const { client } = usePostsContext();
  return useInfiniteQuery({
    queryKey: postsKeys.author(kind, id),
    enabled,
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam }) =>
      callRpc<Post[]>(client, 'list_author_posts', {
        p_kind: kind,
        p_id: id,
        p_before_at: pageParam?.at ?? null,
        p_before_id: pageParam?.id ?? null,
        p_limit: FEED_PAGE_SIZE,
      }),
    getNextPageParam: (page) => nextCursor(page ?? [], 'created_at'),
  });
}

export function usePost(id: string | undefined) {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.post(id ?? ''),
    enabled: !!id,
    queryFn: () => callRpc<Post>(client, 'get_post', { p_post_id: id }),
  });
}

export function useComments(postId: string, parentId: string | null, enabled = true) {
  const { client } = usePostsContext();
  return useInfiniteQuery({
    queryKey: postsKeys.comments(postId, parentId),
    enabled,
    initialPageParam: null as { at: string; id: string } | null,
    queryFn: ({ pageParam }) =>
      callRpc<PostComment[]>(client, 'list_post_comments', {
        p_post_id: postId,
        p_parent_id: parentId,
        p_after_at: pageParam?.at ?? null,
        p_after_id: pageParam?.id ?? null,
        p_limit: COMMENTS_PAGE_SIZE,
      }),
    getNextPageParam: (page) => {
      if (!page || page.length < COMMENTS_PAGE_SIZE) return undefined;
      const last = page[page.length - 1];
      return { at: last.created_at, id: last.id };
    },
  });
}

export function usePostingStatus() {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.status(),
    queryFn: () => callRpc<PostingStatus>(client, 'my_posting_status'),
    staleTime: 60_000,
  });
}

export function useAuthorProfile(kind: string, id: string | null) {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.profile(kind, id),
    enabled: kind === 'sinnapi' || !!id,
    queryFn: () => callRpc<AuthorProfile>(client, 'get_post_author', { p_kind: kind, p_id: id }),
  });
}

export function useFollowers(kind: string, id: string, enabled = true) {
  const { client } = usePostsContext();
  return useInfiniteQuery({
    queryKey: postsKeys.followers(kind, id),
    enabled,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      callRpc<FollowRow[]>(client, 'list_followers', {
        p_kind: kind,
        p_id: id,
        p_before_at: pageParam,
        p_limit: 30,
      }),
    getNextPageParam: (page) => (page && page.length === 30 ? page[29].followed_at : undefined),
  });
}

export function useFollowing(profileId: string, enabled = true) {
  const { client } = usePostsContext();
  return useInfiniteQuery({
    queryKey: postsKeys.following(profileId),
    enabled,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      callRpc<FollowRow[]>(client, 'list_following', {
        p_profile_id: profileId,
        p_before_at: pageParam,
        p_limit: 30,
      }),
    getNextPageParam: (page) => (page && page.length === 30 ? page[29].followed_at : undefined),
  });
}

export function useMyBlocks() {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.blocks(),
    queryFn: () =>
      callRpc<
        { profile_id: string; name: string; avatar_url: string | null; blocked_at: string }[]
      >(client, 'list_my_blocks'),
  });
}

/**
 * The "Businesses to follow" card. Not refetched after a follow: the row
 * stays put and its button turns to Following, so the card doesn't jump
 * under the person's thumb (`useFollow` patches the row instead).
 */
export function useSuggestedBusinesses(limit = 5) {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.suggestions(),
    staleTime: 5 * 60_000,
    queryFn: () =>
      callRpc<SuggestedBusiness[]>(client, 'suggest_businesses_to_follow', { p_limit: limit }),
  });
}

/** Categories a post may be tagged with; they change rarely. */
export function usePostCategories() {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.categories(),
    staleTime: Infinity,
    queryFn: () => callRpc<PostCategory[]>(client, 'list_post_categories'),
  });
}

/**
 * Short-lived URLs for files in the private bucket. Signed in one batch per
 * post, refreshed well before the hour they are valid for runs out.
 */
export function useSignedMedia(paths: string[]) {
  const { client } = usePostsContext();
  return useQuery({
    queryKey: postsKeys.signed(paths),
    enabled: paths.length > 0,
    staleTime: 45 * 60_000,
    gcTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = (await client.storage
        .from(POST_MEDIA_BUCKET)
        .createSignedUrls(paths, 3600)) as {
        data: { path: string | null; signedUrl: string | null; error: string | null }[] | null;
        error: unknown;
      };
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const row of data ?? []) if (row.path && row.signedUrl) map[row.path] = row.signedUrl;
      return map;
    },
  });
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export function useToggleLike() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (post: Post) =>
      callRpc<{ liked: boolean; like_count: number }>(client, 'toggle_post_like', {
        p_post_id: post.id,
      }),
    onMutate: (post) => {
      const liked = !post.viewer.liked;
      patchPost(qc, post.id, (p) => ({
        ...p,
        viewer: { ...p.viewer, liked },
        counts: { ...p.counts, likes: Math.max(0, p.counts.likes + (liked ? 1 : -1)) },
      }));
    },
    onSuccess: (res, post) =>
      patchPost(qc, post.id, (p) => ({
        ...p,
        viewer: { ...p.viewer, liked: res.liked },
        counts: { ...p.counts, likes: res.like_count },
      })),
    onError: (_e, post) =>
      patchPost(qc, post.id, (p) => ({
        ...p,
        viewer: { ...p.viewer, liked: post.viewer.liked },
        counts: { ...p.counts, likes: post.counts.likes },
      })),
  });
}

export function useToggleRepost() {
  const { client, defaultIdentity } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (post: Post) =>
      callRpc<{ reposted: boolean; repost_count: number }>(client, 'toggle_repost', {
        p_post_id: post.id,
        p_as: defaultIdentity === 'sinnapi' ? 'person' : defaultIdentity,
      }),
    onSuccess: (res, post) => {
      patchPost(qc, post.id, (p) => ({
        ...p,
        viewer: { ...p.viewer, reposted: res.reposted },
        counts: { ...p.counts, reposts: res.repost_count },
      }));
      void qc.invalidateQueries({ queryKey: ['posts', 'feed'] });
      void qc.invalidateQueries({ queryKey: postsKeys.status() });
    },
  });
}

/** Upload one composer file to `<viewer>/<uuid>.<ext>` in the private bucket. */
export async function uploadDraftMedia(
  client: PostsClient,
  viewerId: string,
  draft: DraftMedia,
): Promise<string> {
  const ext = extensionFor(draft.file.type);
  if (!ext) throw new Error('media_type_not_allowed');
  const path = `${viewerId}/${draftKey()}.${ext}`;
  const { error } = (await client.storage.from(POST_MEDIA_BUCKET).upload(path, draft.file, {
    contentType: draft.file.type,
    upsert: false,
    cacheControl: '3600',
  })) as {
    error: unknown;
  };
  if (error) throw error;
  return path;
}

export type CreatePostInput = {
  as: PostIdentity;
  body: string;
  media: DraftMedia[];
  embedUrl?: string | null;
  categoryId?: string | null;
  quoteOf?: string | null;
};

export function useCreatePost() {
  const { client, viewerId } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreatePostInput) => {
      const uploaded: Record<string, unknown>[] = [];
      for (const draft of input.media) {
        const path = await uploadDraftMedia(client, viewerId, draft);
        uploaded.push({
          path,
          duration: draft.duration,
          width: draft.width,
          height: draft.height,
          alt: draft.alt.trim() || null,
        });
      }
      return callRpc<Post>(client, 'create_post', {
        p_as: input.as,
        p_body: input.body,
        p_media: uploaded,
        p_embed_url: input.embedUrl || null,
        p_category_id: input.categoryId || null,
        p_quote_of: input.quoteOf || null,
      });
    },
    onSuccess: (post, input) => {
      prependToFeeds(qc, post);
      if (input.quoteOf) {
        patchPost(qc, input.quoteOf, (p) => ({
          ...p,
          counts: { ...p.counts, reposts: p.counts.reposts + 1 },
        }));
      }
      void qc.invalidateQueries({ queryKey: ['posts', 'author'] });
      void qc.invalidateQueries({ queryKey: ['posts', 'profile'] });
      void qc.invalidateQueries({ queryKey: postsKeys.status() });
    },
  });
}

export function useUpdatePost() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      body: string;
      embedUrl: string | null;
      categoryId: string | null;
    }) =>
      callRpc<Post>(client, 'update_post', {
        p_post_id: input.id,
        p_body: input.body,
        p_embed_url: input.embedUrl,
        p_category_id: input.categoryId,
      }),
    onSuccess: (post) => patchPost(qc, post.id, () => post),
  });
}

export function useDeletePost() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => callRpc<void>(client, 'delete_post', { p_post_id: id }),
    onSuccess: (_r, id) => {
      removePost(qc, id);
      qc.removeQueries({ queryKey: postsKeys.post(id) });
      void qc.invalidateQueries({ queryKey: ['posts', 'profile'] });
    },
  });
}

export function useSetCommentsEnabled() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; enabled: boolean }) =>
      callRpc<void>(client, 'set_post_comments_enabled', {
        p_post_id: input.id,
        p_enabled: input.enabled,
      }),
    onSuccess: (_r, input) =>
      patchPost(qc, input.id, (p) => ({ ...p, comments_enabled: input.enabled })),
  });
}

export function useAddComment() {
  const { client, defaultIdentity } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { postId: string; body: string; parentId: string | null }) =>
      callRpc<PostComment>(client, 'add_post_comment', {
        p_post_id: input.postId,
        p_body: input.body,
        p_parent_id: input.parentId,
        p_as: defaultIdentity,
      }),
    onSuccess: (comment) => {
      void qc.invalidateQueries({ queryKey: ['posts', 'comments', comment.post_id] });
      if (comment.status === 'published') {
        patchPost(qc, comment.post_id, (p) => ({
          ...p,
          counts: { ...p.counts, comments: p.counts.comments + 1 },
        }));
      }
      void qc.invalidateQueries({ queryKey: postsKeys.status() });
    },
  });
}

export function useDeleteComment() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (comment: PostComment) =>
      callRpc<void>(client, 'delete_post_comment', { p_comment_id: comment.id }),
    onSuccess: (_r, comment) => {
      void qc.invalidateQueries({ queryKey: ['posts', 'comments', comment.post_id] });
      if (comment.status === 'published') {
        patchPost(qc, comment.post_id, (p) => ({
          ...p,
          counts: { ...p.counts, comments: Math.max(0, p.counts.comments - 1) },
        }));
      }
    },
  });
}

export function useReport() {
  const { client } = usePostsContext();
  return useMutation({
    mutationFn: (input: {
      target: 'post' | 'comment';
      id: string;
      reason: ReportReason;
      details: string;
    }) =>
      input.target === 'post'
        ? callRpc<void>(client, 'report_post', {
            p_post_id: input.id,
            p_reason: input.reason,
            p_details: input.details || null,
          })
        : callRpc<void>(client, 'report_post_comment', {
            p_comment_id: input.id,
            p_reason: input.reason,
            p_details: input.details || null,
          }),
  });
}

export function useFollow() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { kind: 'person' | 'vendor'; id: string; follow: boolean }) =>
      callRpc<{ following: boolean; follower_count: number }>(
        client,
        input.follow ? 'follow_author' : 'unfollow_author',
        { p_kind: input.kind, p_id: input.id },
      ),
    onSuccess: (res, input) => {
      qc.setQueryData<AuthorProfile>(postsKeys.profile(input.kind, input.id), (old) =>
        old
          ? {
              ...old,
              follower_count: res.follower_count,
              viewer: { ...old.viewer, following: res.following },
            }
          : old,
      );
      // Every cached post by this author shows the new state on its button.
      for (const [key, data] of qc.getQueriesData<unknown>({ queryKey: postsKeys.all })) {
        if (!data || (key[1] !== 'feed' && key[1] !== 'author')) continue;
        const inf = data as InfiniteData<Post[]>;
        qc.setQueryData<InfiniteData<Post[]>>(key, {
          ...inf,
          pages: inf.pages.map((page) =>
            page.map((p) =>
              p.author.kind === input.kind && p.author.id === input.id
                ? { ...p, viewer: { ...p.viewer, following_author: res.following } }
                : p,
            ),
          ),
        });
      }
      qc.setQueryData<SuggestedBusiness[]>(postsKeys.suggestions(), (old) =>
        old?.map((s) =>
          s.author.kind === input.kind && s.author.id === input.id
            ? { ...s, following: res.following, follower_count: res.follower_count }
            : s,
        ),
      );
      void qc.invalidateQueries({ queryKey: postsKeys.feed('following') });
      void qc.invalidateQueries({ queryKey: ['posts', 'followers'] });
      void qc.invalidateQueries({ queryKey: ['posts', 'following'] });
    },
  });
}

export function useBlock() {
  const { client } = usePostsContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input:
        | { kind: 'person' | 'vendor'; id: string; unblock?: boolean }
        | { unblockProfileId: string },
    ) =>
      'unblockProfileId' in input
        ? callRpc<void>(client, 'unblock_profile', { p_profile_id: input.unblockProfileId })
        : callRpc<void>(client, input.unblock ? 'unblock_author' : 'block_author', {
            p_kind: input.kind,
            p_id: input.id,
          }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: postsKeys.all }),
  });
}
