'use client';
import type { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Skeleton, Typography } from '@mui/material';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { POST_ERRORS } from '../schema/copy';
import { PostCard } from './PostCard';
import type { PostCategoryOption } from './PostComposerDialog';
import type { Post } from '../types';

/**
 * A list of posts as an ARIA feed (role="feed" + articles with posinset), with
 * a "Load more" button rather than infinite scroll: an accidental scroll must
 * not pull in more content for someone with a tremor, and a button is a place
 * to stop.
 */
export function PostFeed({
  posts,
  isLoading,
  error,
  hasMore,
  isFetchingMore,
  onLoadMore,
  empty,
  label = 'Posts',
  categories,
}: {
  posts: Post[];
  isLoading: boolean;
  error: unknown;
  hasMore: boolean;
  isFetchingMore: boolean;
  onLoadMore: () => void;
  empty?: ReactNode;
  label?: string;
  categories?: PostCategoryOption[];
}) {
  if (isLoading) {
    return (
      <Box
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        aria-busy="true"
        aria-label={`Loading ${label.toLowerCase()}`}
      >
        {[0, 1, 2].map((i) => (
          <Paper
            key={i}
            variant="outlined"
            sx={{ borderRadius: 3.5, p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.5 }}
          >
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
              <Skeleton variant="circular" width={46} height={46} />
              <Skeleton width="40%" />
            </Box>
            <Skeleton variant="rounded" height={i === 1 ? 220 : 60} />
          </Paper>
        ))}
      </Box>
    );
  }
  if (error) {
    return <Alert severity="error">{rpcErrorMessage(error, POST_ERRORS)}</Alert>;
  }
  const visible = posts.filter(
    (p) => p.kind !== 'repost' || (p.original && !('unavailable' in p.original)),
  );
  if (visible.length === 0) {
    return (
      <Paper variant="outlined" sx={{ borderRadius: 3.5, p: 4, textAlign: 'center' }}>
        {empty ?? <Typography color="text.secondary">No posts yet.</Typography>}
      </Paper>
    );
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box
        role="feed"
        aria-label={label}
        aria-busy={isFetchingMore}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        {visible.map((post, i) => (
          <PostCard key={post.id} post={post} posInSet={i + 1} categories={categories} />
        ))}
      </Box>
      {hasMore ? (
        <Button
          onClick={onLoadMore}
          disabled={isFetchingMore}
          variant="outlined"
          color="inherit"
          startIcon={isFetchingMore ? <CircularProgress size={16} /> : null}
          sx={{ alignSelf: 'center', borderRadius: 999, minHeight: 48, px: 4 }}
        >
          {isFetchingMore ? 'Loading…' : 'Load more posts'}
        </Button>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 1 }}>
          You’re all caught up.
        </Typography>
      )}
    </Box>
  );
}

/** Flatten TanStack's pages into one list, keeping the first copy of each post. */
export function flattenPosts(pages: Post[][] | undefined): Post[] {
  const seen = new Set<string>();
  const out: Post[] = [];
  for (const page of pages ?? []) {
    for (const post of page) {
      if (seen.has(post.id)) continue;
      seen.add(post.id);
      out.push(post);
    }
  }
  return out;
}
