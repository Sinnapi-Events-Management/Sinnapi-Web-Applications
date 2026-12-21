'use client';
import type { ReactNode } from 'react';
import { Typography } from '@mui/material';
import { useAuthorPosts } from '../hooks/postsApi';
import { PostFeed, flattenPosts } from './PostFeed';

/**
 * One author's posts, newest first, with load-more. The posts author page
 * uses it, and so does the client portal's business profile (its Posts tab),
 * so a business's posts look the same wherever they are read.
 */
export function AuthorPosts({
  kind,
  id,
  enabled = true,
  empty,
}: {
  kind: 'person' | 'vendor' | 'sinnapi';
  id: string | null;
  /** False keeps the query idle, e.g. while another tab is open. */
  enabled?: boolean;
  empty?: ReactNode;
}) {
  const posts = useAuthorPosts(kind, id, enabled);
  return (
    <PostFeed
      posts={flattenPosts(posts.data?.pages)}
      isLoading={posts.isLoading}
      error={posts.error}
      hasMore={!!posts.hasNextPage}
      isFetchingMore={posts.isFetchingNextPage}
      onLoadMore={() => void posts.fetchNextPage()}
      label="Posts"
      empty={empty ?? <Typography color="text.secondary">No posts yet.</Typography>}
    />
  );
}
