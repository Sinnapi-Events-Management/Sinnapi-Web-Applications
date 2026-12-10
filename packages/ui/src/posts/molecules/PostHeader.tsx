'use client';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Chip, Link, Typography } from '@mui/material';
import { OfficialBadge, PostAvatar } from '../atoms/PostAvatar';
import { usePostsContext } from '../PostsProvider';
import { authorKindLabel, fullTime, shortTime } from '../schema/copy';
import type { PostAuthor, PostCategory } from '../types';

/** Who posted, when, the category tag, and the slots for Follow and the menu. */
export function PostHeader({
  author,
  at,
  edited,
  category,
  postHref,
  follow,
  menu,
  avatarSize = 46,
}: {
  author: PostAuthor;
  at: string | null;
  edited?: boolean;
  category?: PostCategory | null;
  postHref?: string;
  follow?: ReactNode;
  menu?: ReactNode;
  avatarSize?: number;
}) {
  const { links } = usePostsContext();
  const authorHref = links.author(author);
  const time = shortTime(at);

  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
      <PostAvatar author={author} size={avatarSize} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
          {authorHref ? (
            <Link
              component={RouterLink}
              to={authorHref}
              underline="hover"
              color="text.primary"
              sx={{ fontWeight: 700, fontSize: '1.15rem' }}
            >
              {author.name}
            </Link>
          ) : (
            <Typography component="span" sx={{ fontWeight: 700, fontSize: '1.15rem' }}>
              {author.name}
            </Typography>
          )}
          {author.official && <OfficialBadge />}
          <Typography component="span" variant="body2" color="text.secondary">
            · {authorKindLabel(author)} ·{' '}
            {postHref ? (
              <Link component={RouterLink} to={postHref} color="inherit" underline="hover">
                <time dateTime={at ?? undefined} title={fullTime(at)}>
                  {time}
                </time>
              </Link>
            ) : (
              <time dateTime={at ?? undefined} title={fullTime(at)}>
                {time}
              </time>
            )}
            {edited ? ' · Edited' : ''}
          </Typography>
        </Box>
        {category && (
          <Chip
            size="small"
            label={category.name}
            sx={(t) => ({
              mt: 0.25,
              height: 22,
              fontWeight: 700,
              bgcolor: t.palette.secondary.lighter,
              color: t.palette.secondary.dark,
              [`[data-mui-color-scheme="dark"] &`]: {
                bgcolor: 'transparent',
                border: 1,
                borderColor: 'divider',
              },
            })}
          />
        )}
      </Box>
      {follow}
      {menu}
    </Box>
  );
}
