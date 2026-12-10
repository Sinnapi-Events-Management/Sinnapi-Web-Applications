'use client';
import { Box, Typography } from '@mui/material';
import { PostHeader } from './PostHeader';
import { PostMediaGrid } from './PostMediaGrid';
import { QuotedPost } from './QuotedPost';
import type { Post } from '../types';

/**
 * A post as it reads, without the like/comment/share bar or the menu: for
 * the moderation console, where acting on a post as a member would be
 * wrong. Photos and videos still open in the shared viewer.
 */
export function PostPreview({ post }: { post: Post }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <PostHeader
        author={post.author}
        at={post.published_at ?? post.created_at}
        edited={!!post.edited_at}
        category={post.category}
      />
      {post.body && (
        <Typography sx={{ whiteSpace: 'pre-line', fontSize: '1.1rem', overflowWrap: 'anywhere' }}>
          {post.body}
        </Typography>
      )}
      <PostMediaGrid media={post.media} embedUrl={post.embed_url} authorName={post.author.name} />
      {post.kind === 'quote' && <QuotedPost original={post.original} />}
    </Box>
  );
}
