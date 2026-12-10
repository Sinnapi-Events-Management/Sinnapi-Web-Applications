'use client';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { usePostsContext } from '../PostsProvider';
import { postsKeys, useFeed, useFeedHead } from '../hooks/postsApi';
import { FeedSafetyTip } from '../molecules/FeedSafetyTip';
import { PostComposerLauncher } from '../organisms/PostComposerLauncher';
import { PostFeed, flattenPosts } from '../organisms/PostFeed';
import { SuggestedBusinesses } from '../organisms/SuggestedBusinesses';
import type { FeedTab } from '../types';

const TABS: { value: FeedTab; label: string }[] = [
  { value: 'for_you', label: 'For you' },
  { value: 'following', label: 'Following' },
];

/**
 * The feed: composer, For you / Following tabs, and on wide screens a side
 * rail with businesses to follow and the safety tip. The tab lives in the
 * URL (`?tab=following`) so Back and a shared link land on the same tab.
 *
 * Every portal renders this same page; the portal decides the identity a
 * post goes out under through `PostsProvider`.
 */
export function FeedPage({ composerPlaceholder }: { composerPlaceholder?: string }) {
  const { portal } = usePostsContext();
  const [params, setParams] = useSearchParams();
  const tab: FeedTab = params.get('tab') === 'following' ? 'following' : 'for_you';
  const feed = useFeed(tab);
  const head = useFeedHead(tab, !feed.isLoading);
  const qc = useQueryClient();
  const posts = flattenPosts(feed.data?.pages);

  // Something newer than the top of the list arrived since it was loaded.
  const at = (p: { published_at: string | null; created_at: string }) =>
    p.published_at ?? p.created_at;
  const newer =
    !!head.data && !!posts[0] && head.data.id !== posts[0].id && at(head.data) > at(posts[0]);

  const showNewer = () => {
    void qc.resetQueries({ queryKey: postsKeys.feed(tab) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setTab = (next: FeedTab) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'for_you') p.delete('tab');
        else p.set('tab', next);
        return p;
      },
      { replace: true },
    );

  const followingEmpty = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, textAlign: 'left' }}>
      <Typography sx={{ fontWeight: 700, fontSize: '1.15rem' }}>Nothing here yet</Typography>
      <Typography color="text.secondary">
        Follow businesses and people to see their posts here. Sinnapi updates show up too.
      </Typography>
      <SuggestedBusinesses variant="plain" />
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 680px) 320px' },
        justifyContent: 'center',
        gap: 3,
        alignItems: 'start',
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <PostComposerLauncher placeholder={composerPlaceholder} />
        <Tabs
          value={tab}
          onChange={(_, v: FeedTab) => setTab(v)}
          aria-label="Which posts to show"
          textColor="inherit"
          TabIndicatorProps={{ sx: { bgcolor: 'secondary.dark', height: 3 } }}
          sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 48 }}
        >
          {TABS.map((t) => (
            <Tab
              key={t.value}
              value={t.value}
              label={t.label}
              sx={{ minHeight: 48, fontWeight: 700, fontSize: '1.1rem', textTransform: 'none' }}
            />
          ))}
        </Tabs>
        {newer && (
          <Box
            sx={{
              position: 'sticky',
              top: 76,
              zIndex: 2,
              display: 'flex',
              justifyContent: 'center',
              height: 0,
              overflow: 'visible',
            }}
          >
            <Button
              onClick={showNewer}
              variant="contained"
              color="secondary"
              disableElevation
              startIcon={<ArrowUpwardIcon />}
              sx={{ borderRadius: 999, minHeight: 44, px: 2.5, fontWeight: 700, boxShadow: 3 }}
            >
              New posts
            </Button>
          </Box>
        )}
        {tab === 'following' && (feed.data?.pages[0]?.length ?? 0) > 0 && (
          <Typography variant="body2" color="text.secondary">
            Posts from people and businesses you follow, plus Sinnapi updates.
          </Typography>
        )}
        <PostFeed
          posts={posts}
          isLoading={feed.isLoading}
          error={feed.error}
          hasMore={!!feed.hasNextPage}
          isFetchingMore={feed.isFetchingNextPage}
          onLoadMore={() => void feed.fetchNextPage()}
          label={tab === 'following' ? 'Following' : 'For you'}
          empty={
            tab === 'following' ? (
              followingEmpty
            ) : (
              <Typography color="text.secondary">
                No posts yet. Be the first to share something from an event.
              </Typography>
            )
          }
        />
      </Box>
      <Box
        sx={{
          display: { xs: 'none', lg: 'flex' },
          flexDirection: 'column',
          gap: 2,
          position: 'sticky',
          top: 88,
        }}
      >
        <SuggestedBusinesses />
        <FeedSafetyTip portal={portal} />
      </Box>
    </Box>
  );
}
