'use client';
import { useSearchParams } from 'react-router-dom';
import { Box, Tab, Tabs } from '@mui/material';
import { AuthorHeader } from '../organisms/AuthorHeader';
import { FollowList } from '../organisms/FollowList';
import { AuthorPosts } from '../organisms/AuthorPosts';

type AuthorTab = 'posts' | 'followers' | 'following';

/**
 * A person's, a business's or Sinnapi's page: header, then Posts and (for
 * people and businesses) Followers; a person also has Following. The tab is
 * in the URL so the follower count can link straight to it.
 */
export function AuthorPage({
  kind,
  id,
}: {
  kind: 'person' | 'vendor' | 'sinnapi';
  id: string | null;
}) {
  const [params, setParams] = useSearchParams();
  const tabs: { value: AuthorTab; label: string }[] = [
    { value: 'posts', label: 'Posts' },
    ...(kind !== 'sinnapi' ? [{ value: 'followers' as const, label: 'Followers' }] : []),
    ...(kind === 'person' ? [{ value: 'following' as const, label: 'Following' }] : []),
  ];
  const asked = params.get('tab') as AuthorTab | null;
  const tab: AuthorTab = tabs.some((t) => t.value === asked) ? asked! : 'posts';

  const setTab = (next: AuthorTab) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'posts') p.delete('tab');
        else p.set('tab', next);
        return p;
      },
      { replace: true },
    );

  return (
    <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <AuthorHeader
        kind={kind}
        id={id}
        onShowFollowers={kind !== 'sinnapi' ? () => setTab('followers') : undefined}
      />
      {tabs.length > 1 && (
        <Tabs
          value={tab}
          onChange={(_, v: AuthorTab) => setTab(v)}
          aria-label="Sections"
          textColor="inherit"
          TabIndicatorProps={{ sx: { bgcolor: 'secondary.dark', height: 3 } }}
          sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 48 }}
        >
          {tabs.map((t) => (
            <Tab
              key={t.value}
              value={t.value}
              label={t.label}
              sx={{ minHeight: 48, fontWeight: 700, fontSize: '1.1rem', textTransform: 'none' }}
            />
          ))}
        </Tabs>
      )}
      {tab === 'posts' && <AuthorPosts kind={kind} id={id} />}
      {tab === 'followers' && kind !== 'sinnapi' && id && (
        <FollowList mode="followers" kind={kind} id={id} />
      )}
      {tab === 'following' && kind === 'person' && id && (
        <FollowList mode="following" profileId={id} />
      )}
    </Box>
  );
}
