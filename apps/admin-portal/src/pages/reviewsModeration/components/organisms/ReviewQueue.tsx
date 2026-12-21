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
import { useAdminReviews } from '../../hooks/reviewsModerationApi';
import { MODERATION_ERRORS, type ReviewFilter } from '../../schema';
import ReviewQueueItem from '../molecules/ReviewQueueItem';
import ReviewCasePanel from './ReviewCasePanel';

/**
 * Master–detail, the same shape as the posts console: the queue on the left,
 * the selected case on the right, sticky. On a phone they take turns, with
 * Back returning to the list. After a decision the next review opens by
 * itself, so a moderator works down the queue without reaching for the list.
 */
export default function ReviewQueue({
  filter,
  empty,
  onDecided,
}: {
  filter: ReviewFilter;
  empty: string;
  onDecided: (message: string) => void;
}) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const q = useAdminReviews(filter, search);
  const rows = q.data?.pages.flat() ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(draft.trim()), 350);
    return () => clearTimeout(t);
  }, [draft]);

  const selectedIndex = rows.findIndex((r) => r.id === selectedId);
  const selected = selectedIndex >= 0 ? rows[selectedIndex] : wide ? rows[0] : undefined;

  const decided = (message: string) => {
    // On a queue tab the decided review leaves the list; open its neighbour.
    const idx = selected ? rows.indexOf(selected) : -1;
    const next = idx >= 0 ? (rows[idx + 1] ?? rows[idx - 1]) : undefined;
    setSelectedId(filter === 'all' ? (selected?.id ?? null) : wide && next ? next.id : null);
    onDecided(message);
  };

  const list = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 0 }}>
      <TextField
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Search words, vendor, client or booking code"
        inputProps={{ 'aria-label': 'Search reviews' }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        }}
      />
      {q.isLoading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={112} />)
      ) : q.error ? (
        <Alert severity="error">{rpcErrorMessage(q.error, MODERATION_ERRORS)}</Alert>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          {search ? 'No reviews match your search.' : empty}
        </Typography>
      ) : (
        <>
          <Box
            component="ul"
            aria-label="Reviews"
            sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            {rows.map((r) => (
              <li key={r.id}>
                <ReviewQueueItem
                  row={r}
                  selected={selected?.id === r.id}
                  onSelect={() => setSelectedId(r.id)}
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
        <ReviewCasePanel key={selected.id} row={selected} onDecided={decided} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(280px, 380px) minmax(0, 1fr)',
        gap: 2.5,
        alignItems: 'start',
      }}
    >
      {list}
      <Box sx={{ position: 'sticky', top: 88, minWidth: 0 }}>
        {selected ? <ReviewCasePanel key={selected.id} row={selected} onDecided={decided} /> : null}
      </Box>
    </Box>
  );
}
