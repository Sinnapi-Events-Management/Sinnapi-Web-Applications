'use client';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { usePostsContext } from '../PostsProvider';
import { PostHeader } from './PostHeader';
import { PostMediaGrid } from './PostMediaGrid';
import { isUnavailable, type Post } from '../types';

/** The post inside a quote repost — compact, links through to the original. */
export function QuotedPost({ original }: { original: Post['original'] }) {
  const { links } = usePostsContext();
  if (!original) return null;
  if (isUnavailable(original)) {
    return (
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 3, px: 2, py: 1.5 }}>
        <Typography color="text.secondary">This post is no longer available.</Typography>
      </Box>
    );
  }
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 3,
        px: 2,
        py: 1.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <PostHeader
        author={original.author}
        at={original.published_at ?? original.created_at}
        postHref={links.post(original.id)}
        avatarSize={32}
      />
      {original.body && (
        <Typography
          component={RouterLink}
          to={links.post(original.id)}
          sx={{
            color: 'text.primary',
            textDecoration: 'none',
            whiteSpace: 'pre-line',
            fontSize: '1.05rem',
          }}
        >
          {original.body}
        </Typography>
      )}
      <PostMediaGrid
        media={original.media}
        embedUrl={original.embed_url}
        authorName={original.author.name}
      />
    </Box>
  );
}
