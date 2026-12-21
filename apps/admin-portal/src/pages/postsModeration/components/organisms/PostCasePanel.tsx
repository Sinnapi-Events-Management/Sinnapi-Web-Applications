import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Divider,
  Link,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { PostPreview, fullTime } from '@sinnapi/ui/posts';
import { useReviewPost } from '../../hooks/postsModerationApi';
import { MODERATION_ERRORS, REMOVE_REASONS, type PostCase, type QueuedPost } from '../../schema';
import AccountSummary from '../molecules/AccountSummary';
import ModerationStatusChip from '../molecules/ModerationStatusChip';
import ReportList from '../molecules/ReportList';
import { whyQueued } from '../molecules/QueueItem';
import RestrictDialog from './RestrictDialog';

const OTHER = '__other';

/**
 * One post under review: what it says, why it is here, who reported it, the
 * account behind it, and the two decisions — re-publish, or remove with a
 * reason the author will read.
 */
export default function PostCasePanel({
  row,
  canRestrict,
  onDecided,
  showOpenLink = true,
}: {
  row: QueuedPost | PostCase;
  canRestrict: boolean;
  onDecided: (message: string) => void;
  showOpenLink?: boolean;
}) {
  const review = useReviewPost();
  const [reason, setReason] = useState<string>('');
  const [other, setOther] = useState('');
  const [restricting, setRestricting] = useState(false);
  const p = row.post;
  const why = whyQueued(row);
  const finalReason = reason === OTHER ? other.trim() : reason;
  const deleted = 'deleted_at' in row && !!row.deleted_at;

  const decide = (decision: 'publish' | 'remove') =>
    review.mutate(
      { postId: p.id, decision, reason: decision === 'remove' ? finalReason : undefined },
      {
        onSuccess: () => {
          setReason('');
          setOther('');
          onDecided(
            decision === 'publish'
              ? 'Post re-published. Its reports are closed.'
              : 'Post removed. The author has been told why.',
          );
        },
      },
    );

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={`Post by ${p.author.name}`}
      sx={{
        borderRadius: 3.5,
        p: { xs: 2, sm: 2.5 },
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <ModerationStatusChip status={p.status} reportCount={row.report_count} />
        {why && (
          <Typography variant="body2" color="text.secondary">
            {why}
          </Typography>
        )}
        <Box sx={{ flex: 1 }} />
        {showOpenLink && (
          <Link component={RouterLink} to={`/posts/${p.id}`} underline="hover" variant="body2">
            Open case
          </Link>
        )}
      </Box>

      {deleted && <Alert severity="info">The author deleted this post.</Alert>}
      {p.status === 'removed' && p.status_reason && (
        <Alert severity="warning" variant="outlined">
          Removed{row.moderated_by ? ` by ${row.moderated_by}` : ''}
          {row.moderated_at ? ` on ${fullTime(row.moderated_at)}` : ''}. Reason: {p.status_reason}
        </Alert>
      )}

      <PostPreview post={p} />
      <Divider />
      <ReportList reports={row.reports} />
      <AccountSummary
        account={row.account}
        onRestrict={canRestrict ? () => setRestricting(true) : undefined}
      />

      {!deleted && (
        <>
          <Divider />
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {p.status !== 'published' && (
              <Button
                variant="contained"
                color="success"
                disableElevation
                disabled={review.isPending}
                onClick={() => decide('publish')}
                sx={{ minHeight: 48, alignSelf: 'flex-start', px: 3, fontWeight: 700 }}
              >
                {p.status === 'removed' ? 'Restore and publish' : 'Re-publish'}
              </Button>
            )}
            {p.status === 'published' && row.report_count > 0 && (
              <Button
                variant="outlined"
                color="inherit"
                disabled={review.isPending}
                onClick={() => decide('publish')}
                sx={{ minHeight: 48, alignSelf: 'flex-start', px: 3, fontWeight: 700 }}
              >
                Keep it up and close the reports
              </Button>
            )}
            {p.status !== 'removed' && (
              <Box
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  flexWrap: 'wrap',
                  alignItems: 'flex-start',
                }}
              >
                <TextField
                  select
                  label="Reason the author will see"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  sx={{ minWidth: 260, flex: 1 }}
                >
                  {REMOVE_REASONS.map((r) => (
                    <MenuItem key={r} value={r}>
                      {r}
                    </MenuItem>
                  ))}
                  <MenuItem value={OTHER}>Something else…</MenuItem>
                </TextField>
                {reason === OTHER && (
                  <TextField
                    label="Write the reason"
                    value={other}
                    onChange={(e) => setOther(e.target.value)}
                    inputProps={{ maxLength: 200 }}
                    sx={{ minWidth: 260, flex: 1 }}
                  />
                )}
                <Button
                  variant="contained"
                  color="error"
                  disableElevation
                  disabled={finalReason.length < 3 || review.isPending}
                  onClick={() => decide('remove')}
                  sx={{ minHeight: 56, px: 3, fontWeight: 700 }}
                >
                  Remove post
                </Button>
              </Box>
            )}
            {review.error && (
              <Alert severity="error">{rpcErrorMessage(review.error, MODERATION_ERRORS)}</Alert>
            )}
          </Box>
        </>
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
