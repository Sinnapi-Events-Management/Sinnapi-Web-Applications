'use client';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Paper, Skeleton, Typography } from '@mui/material';
import { PostAvatar } from '../atoms/PostAvatar';
import { FollowButton } from '../molecules/FollowButton';
import { usePostsContext } from '../PostsProvider';
import { useSuggestedBusinesses } from '../hooks/postsApi';
import { countLabel } from '../schema/copy';

/**
 * "Businesses to follow": active businesses the viewer does not follow yet,
 * the most recently active first. Renders nothing when there are none, so a
 * person who follows everyone doesn't get an empty card.
 */
export function SuggestedBusinesses({ variant = 'card' }: { variant?: 'card' | 'plain' }) {
  const { links, portal } = usePostsContext();
  const q = useSuggestedBusinesses();
  if (portal === 'admin') return null;
  if (!q.isLoading && (q.error || !q.data || q.data.length === 0)) return null;

  const list = (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {q.isLoading
        ? [0, 1, 2].map((i) => (
            <Box component="li" key={i} sx={{ display: 'flex', gap: 1.5, py: 1 }}>
              <Skeleton variant="rounded" width={40} height={40} />
              <Skeleton sx={{ flex: 1 }} />
            </Box>
          ))
        : q.data!.map((s) => {
            const href = links.author(s.author);
            return (
              <Box
                component="li"
                key={s.author.id}
                sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}
              >
                <PostAvatar author={s.author} size={40} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {href ? (
                    <Link
                      component={RouterLink}
                      to={href}
                      underline="hover"
                      color="text.primary"
                      sx={{ fontWeight: 700, display: 'block' }}
                      noWrap
                    >
                      {s.author.name}
                    </Link>
                  ) : (
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {s.author.name}
                    </Typography>
                  )}
                  <Typography variant="body2" color="text.secondary" noWrap>
                    Business · {countLabel(s.follower_count, 'follower')}
                  </Typography>
                </Box>
                {s.author.id && (
                  <FollowButton
                    kind="vendor"
                    id={s.author.id}
                    following={!!s.following}
                    name={s.author.name}
                  />
                )}
              </Box>
            );
          })}
    </Box>
  );

  if (variant === 'plain') return list;
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-labelledby="suggested-title"
      sx={{ borderRadius: 3.5, p: 2.25 }}
    >
      <Typography id="suggested-title" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>
        Businesses to follow
      </Typography>
      {list}
    </Paper>
  );
}
