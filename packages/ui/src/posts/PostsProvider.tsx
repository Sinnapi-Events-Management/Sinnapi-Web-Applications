'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Toast } from '../molecules/toast/Toast';
import { useToast, type ToastApi } from '../molecules/toast/useToast';
import type { PostAuthor, PostIdentity } from './types';

/**
 * The slice of a Supabase client the posts kit uses, duck-typed and injected
 * for the same reason `useRealtimeRefresh` does it: `@sinnapi/ui` carries no
 * data client, and each portal builds its own with its own storage key.
 */
export type PostsRpcResult = { data: unknown; error: unknown };

export type PostsClient = {
  // PostgREST's builder is thenable rather than a Promise, and its generic
  // signature is far wider than anything this kit needs.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc: (fn: string, args?: Record<string, unknown>) => any;
  storage: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    from: (bucket: string) => any;
  };
};

/** Where the kit's links go. Each portal routes differently; null hides a link. */
export type PostsLinks = {
  /** The feed itself — where "Back" goes when there is no history to return to. */
  feed: string;
  post: (postId: string) => string;
  author: (author: PostAuthor) => string | null;
  /** "Request quote" on a business post. Null hides the button. */
  requestQuote?: ((author: PostAuthor) => string | null) | null;
  /** The URL a share sends people to (absolute). */
  shareUrl: (postId: string) => string;
};

export type PostsContextValue = {
  client: PostsClient;
  viewerId: string;
  portal: 'client' | 'vendor' | 'admin';
  /** The identity a new post/comment uses unless the writer picks another. */
  defaultIdentity: PostIdentity;
  links: PostsLinks;
};

type PostsContextFull = PostsContextValue & {
  /** One toast for every outcome in the kit (posted, reported, blocked…). */
  notify: Pick<ToastApi, 'success' | 'info' | 'warning' | 'error'>;
};

const PostsContext = createContext<PostsContextFull | null>(null);

export type PostsProviderProps = PostsContextValue & { children: ReactNode };

/**
 * Mounted once per portal around the routes that show posts. Everything in
 * the kit reads the client, the viewer and the link builders from here.
 */
export function PostsProvider({
  client,
  viewerId,
  portal,
  defaultIdentity,
  links,
  children,
}: PostsProviderProps) {
  const toast = useToast();
  const { success, info, warning, error, dismiss } = toast;
  const value = useMemo(
    () => ({
      client,
      viewerId,
      portal,
      defaultIdentity,
      links,
      notify: { success, info, warning, error },
    }),
    [client, viewerId, portal, defaultIdentity, links, success, info, warning, error],
  );
  return (
    <PostsContext.Provider value={value}>
      {children}
      <Toast
        toast={toast.toast}
        onClose={dismiss}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </PostsContext.Provider>
  );
}

export function usePostsContext(): PostsContextFull {
  const value = useContext(PostsContext);
  if (!value) throw new Error('usePostsContext must be used inside <PostsProvider>');
  return value;
}

export const POST_MEDIA_BUCKET = 'post-media';
