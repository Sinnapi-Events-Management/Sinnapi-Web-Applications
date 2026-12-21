import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Link,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { PostAvatar, shortTime } from '@sinnapi/ui/posts';
import { useQueuedComments, useReviewComment } from '../../hooks/postsModerationApi';
import { MODERATION_ERRORS, REMOVE_REASONS, type QueuedComment } from '../../schema';
import AccountSummary from '../molecules/AccountSummary';
import ModerationStatusChip from '../molecules/ModerationStatusChip';
import ReportList from '../molecules/ReportList';
import { whyQueued } from '../molecules/QueueItem';
import RestrictDialog from './RestrictDialog';

/** Held, hidden and reported comments, one card each, oldest first. */
export default function CommentQueue({
  empty,
  canRestrict,
  onDecided,
}: {
  empty: string;
  canRestrict: boolean;
  onDecided: (message: string) => void;
}) {
  const held = useQueuedComments('needs_review');
  const reported = useQueuedComments('reported');
  const rows = [...(held.data?.pages.flat() ?? []), ...(reported.data?.pages.flat() ?? [])];
  const error = held.error ?? reported.error;

  if (held.isLoading || reported.isLoading)
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {[0, 1].map((i) => (
          <Skeleton key={i} variant="rounded" height={140} />
        ))}
      </Box>
    );
  if (error) return <Alert severity="error">{rpcErrorMessage(error, MODERATION_ERRORS)}</Alert>;
  if (rows.length === 0)
    return (
      <Typography color="text.secondary" sx={{ py: 3 }}>
        {empty}
      </Typography>
    );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 820 }}>
      {rows.map((r) => (
        <CommentCase key={r.comment.id} row={r} canRestrict={canRestrict} onDecided={onDecided} />
      ))}
      {(held.hasNextPage || reported.hasNextPage) && (
        <Button
          onClick={() => {
            if (held.hasNextPage) void held.fetchNextPage();
            if (reported.hasNextPage) void reported.fetchNextPage();
          }}
        >
          Load more
        </Button>
      )}
    </Box>
  );
}

function CommentCase({
  row,
  canRestrict,
  onDecided,
}: {
  row: QueuedComment;
  canRestrict: boolean;
  onDecided: (message: string) => void;
}) {
  const review = useReviewComment();
  const [reason, setReason] = useState('');
  const [restricting, setRestricting] = useState(false);
  const c = row.comment;
  const why = whyQueued(row);

  const decide = (decision: 'publish' | 'remove') =>
    review.mutate(
      { commentId: c.id, decision, reason: decision === 'remove' ? reason : undefined },
      {
        onSuccess: () =>
          onDecided(decision === 'publish' ? 'Comment published.' : 'Comment removed.'),
      },
    );

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={`Comment by ${c.author.name}`}
      sx={{ borderRadius: 3.5, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <ModerationStatusChip status={c.status} reportCount={row.report_count} />
        {why && (
          <Typography variant="body2" color="text.secondary">
            {why}
          </Typography>
        )}
      </Box>
      <Box sx={{ display: 'flex', gap: 1.25 }}>
        <PostAvatar author={c.author} size={36} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2">
            <strong>{c.author.name}</strong> · {shortTime(c.created_at)}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {c.body}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            On{' '}
            <Link component={RouterLink} to={`/posts/${c.post_id}`} underline="hover">
              “{row.post_excerpt || 'a post'}”
            </Link>
          </Typography>
        </Box>
      </Box>
      <ReportList reports={row.reports} />
      <AccountSummary
        account={row.account}
        onRestrict={canRestrict ? () => setRestricting(true) : undefined}
      />
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <Button
          variant={c.status === 'published' ? 'outlined' : 'contained'}
          color={c.status === 'published' ? 'inherit' : 'success'}
          disableElevation
          disabled={review.isPending}
          onClick={() => decide('publish')}
          sx={{ minHeight: 56, fontWeight: 700 }}
        >
          {c.status === 'published' ? 'Keep it and close the reports' : 'Publish'}
        </Button>
        <TextField
          select
          label="Reason the author will see"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          sx={{ minWidth: 240, flex: 1 }}
        >
          {REMOVE_REASONS.map((r) => (
            <MenuItem key={r} value={r}>
              {r}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="contained"
          color="error"
          disableElevation
          disabled={!reason || review.isPending}
          onClick={() => decide('remove')}
          sx={{ minHeight: 56, fontWeight: 700 }}
        >
          Remove comment
        </Button>
      </Box>
      {review.error && (
        <Alert severity="error">{rpcErrorMessage(review.error, MODERATION_ERRORS)}</Alert>
      )}
      {restricting && (
        <RestrictDialog
          account={row.account}
          onClose={() => setRestricting(false)}
          onDone={(m) => {
            setRestricting(false);
            onDecided(m);
          }}
        />
      )}
    </Paper>
  );
}
