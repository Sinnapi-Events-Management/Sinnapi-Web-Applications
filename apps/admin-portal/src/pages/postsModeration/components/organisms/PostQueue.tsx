import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  InputAdornment,
  Skeleton,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { rpcErrorMessage } from '@sinnapi/ui';
import { useQueuedPosts } from '../../hooks/postsModerationApi';
import { MODERATION_ERRORS, type PostFilter } from '../../schema';
import QueueItem from '../molecules/QueueItem';
import PostCasePanel from './PostCasePanel';

/**
 * Master–detail: the queue on the left, the selected post on the right. On
 * a phone the two take turns, with Back returning to the list. After a
 * decision the next post opens by itself, so a moderator can work down the
 * queue without reaching for the list.
 */
export default function PostQueue({
  filter,
  searchable,
  empty,
  canRestrict,
  onDecided,
}: {
  filter: PostFilter;
  searchable: boolean;
  empty: string;
  canRestrict: boolean;
  onDecided: (message: string) => void;
}) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const q = useQueuedPosts(filter, search);
  const rows = q.data?.pages.flat() ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(draft.trim()), 350);
    return () => clearTimeout(t);
  }, [draft]);

  // Keep a selection on wide screens; fall forward to the next row when the
  // selected post leaves this list after a decision.
  const selectedIndex = rows.findIndex((r) => r.post.id === selectedId);
  const selected = selectedIndex >= 0 ? rows[selectedIndex] : wide ? rows[0] : undefined;

  const list = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 0 }}>
      {searchable && (
        <TextField
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search words, names or emails"
          inputProps={{ 'aria-label': 'Search posts' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
      )}
      {q.isLoading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={92} />)
      ) : q.error ? (
        <Alert severity="error">{rpcErrorMessage(q.error, MODERATION_ERRORS)}</Alert>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          {empty}
        </Typography>
      ) : (
        <>
          <Box
            component="ul"
            aria-label="Posts to review"
            sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            {rows.map((r) => (
              <li key={r.post.id}>
                <QueueItem
                  row={r}
                  selected={selected?.post.id === r.post.id}
                  onSelect={() => setSelectedId(r.post.id)}
                />
              </li>
            ))}
          </Box>
          {q.hasNextPage && (
            <Button onClick={() => void q.fetchNextPage()} disabled={q.isFetchingNextPage}>
              Load more
            </Button>
          )}
        </>
      )}
    </Box>
  );

  const decided = (message: string) => {
    // The post that follows in the list opens next.
    const idx = selected ? rows.indexOf(selected) : -1;
    const next = idx >= 0 ? (rows[idx + 1] ?? rows[idx - 1]) : undefined;
    setSelectedId(wide && next ? next.post.id : null);
    onDecided(message);
  };

  if (!wide) {
    if (!selected) return list;
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => setSelectedId(null)}
          color="inherit"
          sx={{ alignSelf: 'flex-start', minHeight: 44, fontWeight: 700 }}
        >
          Back to the list
        </Button>
        <PostCasePanel
          key={selected.post.id}
          row={selected}
          canRestrict={canRestrict}
          onDecided={decided}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(280px, 360px) minmax(0, 1fr)',
        gap: 2.5,
        alignItems: 'start',
      }}
    >
      {list}
      {selected ? (
        <PostCasePanel
          key={selected.post.id}
          row={selected}
          canRestrict={canRestrict}
          onDecided={decided}
        />
      ) : (
        <Box />
      )}
    </Box>
  );
}
