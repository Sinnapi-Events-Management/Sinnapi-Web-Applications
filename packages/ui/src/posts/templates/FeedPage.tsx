'use client';
import { useSearchParams } from 'react-router-dom';
import { Box, Tab, Tabs, Typography } from '@mui/material';
import { usePostsContext } from '../PostsProvider';
import { useFeed } from '../hooks/postsApi';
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
        {tab === 'following' && (feed.data?.pages[0]?.length ?? 0) > 0 && (
          <Typography variant="body2" color="text.secondary">
            Posts from people and businesses you follow, plus Sinnapi updates.
          </Typography>
        )}
        <PostFeed
          posts={flattenPosts(feed.data?.pages)}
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
