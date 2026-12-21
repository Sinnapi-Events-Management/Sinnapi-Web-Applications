'use client';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Chip, Link, Typography } from '@mui/material';
import { goldToneSx } from '../atoms/goldTone';
import { OfficialBadge, PostAvatar } from '../atoms/PostAvatar';
import { usePostsContext } from '../PostsProvider';
import { authorKindLabel, fullTime, shortTime } from '../schema/copy';
import type { PostAuthor, PostCategory } from '../types';

/**
 * Who posted, when, and the category tag, laid out the way LinkedIn and
 * Instagram do it:
 *
 *   [avatar] Name ✓ · Follow                 [action] [menu]
 *            Business · 5d · [Category]
 *
 * `follow` sits inline after the name (a text link, not a pill). `action` is
 * the post's one call to action (e.g. Request quote), top-right next to
 * `menu`, so the header carries one pill at most.
 */
export function PostHeader({
  author,
  at,
  edited,
  category,
  postHref,
  follow,
  action,
  menu,
  avatarSize = 46,
  nameId,
}: {
  author: PostAuthor;
  at: string | null;
  edited?: boolean;
  category?: PostCategory | null;
  postHref?: string;
  follow?: ReactNode;
  action?: ReactNode;
  menu?: ReactNode;
  avatarSize?: number;
  /** id on the name, so a card can use it as its accessible label. */
  nameId?: string;
}) {
  const { links } = usePostsContext();
  const authorHref = links.author(author);
  const time = shortTime(at);
  const nameSx = { fontWeight: 700, fontSize: '1.15rem', lineHeight: 1.25 } as const;
  const timeEl = (
    <time dateTime={at ?? undefined} title={fullTime(at)}>
      {time}
    </time>
  );

  return (
    <Box sx={{ display: 'flex', gap: { xs: 1.25, sm: 1.5 }, alignItems: 'center' }}>
      <PostAvatar author={author} size={avatarSize} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', columnGap: 0.75, flexWrap: 'wrap' }}>
          {authorHref ? (
            <Link
              component={RouterLink}
              to={authorHref}
              id={nameId}
              underline="hover"
              color="text.primary"
              sx={{ ...nameSx, overflowWrap: 'anywhere' }}
            >
              {author.name}
            </Link>
          ) : (
            <Typography component="span" id={nameId} sx={{ ...nameSx, overflowWrap: 'anywhere' }}>
              {author.name}
            </Typography>
          )}
          {author.official && <OfficialBadge />}
          {follow && (
            <>
              <Typography component="span" color="text.secondary" aria-hidden>
                ·
              </Typography>
              {follow}
            </>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            columnGap: 0.75,
            rowGap: 0.25,
            flexWrap: 'wrap',
            mt: 0.25,
          }}
        >
          <Typography
            component="span"
            variant="body2"
            color="text.secondary"
            sx={{ lineHeight: 1.3 }}
          >
            {authorKindLabel(author)} ·{' '}
            {postHref ? (
              <Link component={RouterLink} to={postHref} color="inherit" underline="hover">
                {timeEl}
              </Link>
            ) : (
              timeEl
            )}
            {edited ? ' · Edited' : ''}
          </Typography>
          {category && (
            <Chip
              size="small"
              label={category.name}
              sx={{
                ...goldToneSx,
                height: 24,
                fontSize: '0.9rem',
                fontWeight: 700,
                letterSpacing: '0.2px',
                '& .MuiChip-label': { px: 1.25 },
              }}
            />
          )}
        </Box>
      </Box>
      {(action || menu) && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            flex: 'none',
            alignSelf: 'flex-start',
          }}
        >
          {action}
          {menu}
        </Box>
      )}
    </Box>
  );
}
