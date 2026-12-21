import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Divider,
  Link,
  Paper,
  Rating,
  Skeleton,
  Stack,
  Typography,
  alpha,
} from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { fullTime } from '@sinnapi/ui/posts';
import { ratingShortLabel } from '@sinnapi/ui/reviews';
import { formatDate } from '@/lib/config';
import { useModerateReview, useReviewCase } from '../../hooks/reviewsModerationApi';
import {
  ACTION_DONE,
  MODERATION_ERRORS,
  type AdminReview,
  type ModerationAction,
} from '../../schema';
import ReviewStatusChip from '../atoms/ReviewStatusChip';
import ReviewDecision from '../molecules/ReviewDecision';
import ReviewHistory from '../molecules/ReviewHistory';
import ReviewReportList from '../molecules/ReviewReportList';

/**
 * One review's case: who rated whom on which booking, what they said, the
 * vendor's reply, every report, the decision, and the history.
 *
 * The list row paints at once; reports and history come from
 * `admin_get_review` and fill in a moment later, so switching cases never
 * blanks the panel.
 */
export default function ReviewCasePanel({
  row,
  onDecided,
}: {
  row: AdminReview;
  onDecided: (message: string) => void;
}) {
  const detail = useReviewCase(row.id);
  const moderate = useModerateReview();
  const r = detail.data ?? row;

  const decide = (action: ModerationAction, note: string) =>
    moderate.mutate(
      { reviewId: row.id, action, note },
      { onSuccess: () => onDecided(ACTION_DONE[action]) },
    );

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={`Review of ${r.vendor.name}`}
      sx={{
        borderRadius: 3.5,
        p: { xs: 2, sm: 2.5 },
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      {/* Who, whom, which booking */}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.3 }}>
            <Link
              component={RouterLink}
              to={`/vendors/${r.vendor.id}`}
              color="inherit"
              underline="hover"
            >
              {r.vendor.name}
            </Link>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
            Rated by{' '}
            {r.client.id ? (
              <Link component={RouterLink} to={`/clients/${r.client.id}`} underline="hover">
                {r.client.name ?? 'a client'}
              </Link>
            ) : (
              (r.client.name ?? 'a client')
            )}
            {r.client.email ? ` (${r.client.email})` : ''}
            {r.booking.id && (
              <>
                {' · '}
                <Link
                  component={RouterLink}
                  to={`/bookings/${r.booking.id}`}
                  underline="hover"
                  sx={{ fontFamily: 'monospace' }}
                >
                  {r.booking.reference_no ?? 'booking'}
                </Link>
                {r.booking.event_date ? ` · event ${formatDate(r.booking.event_date)}` : ''}
              </>
            )}
          </Typography>
        </Box>
        <ReviewStatusChip status={r.status} openReports={r.open_reports} />
      </Box>

      {r.status !== 'published' && r.moderated_at && (
        <Alert severity={r.status === 'removed' ? 'error' : 'warning'} variant="outlined">
          {r.status === 'removed' ? 'Removed' : 'Hidden'}
          {r.moderated_by ? ` by ${r.moderated_by}` : ''} on {fullTime(r.moderated_at)}
          {r.moderation_note ? `. Note: ${r.moderation_note}` : ''}
        </Alert>
      )}

      {/* The review */}
      <Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap' }}>
          <Rating value={r.rating} readOnly />
          <Typography variant="body2" fontWeight={600}>
            {ratingShortLabel(r.rating)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            · {fullTime(r.created_at)}
            {r.edited_at ? ` · changed ${fullTime(r.edited_at)}` : ''}
          </Typography>
        </Stack>
        {r.title && (
          <Typography fontWeight={700} sx={{ mt: 1, overflowWrap: 'anywhere' }}>
            {r.title}
          </Typography>
        )}
        {r.body ? (
          <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {r.body}
          </Typography>
        ) : (
          !r.title && (
            <Typography color="text.secondary" sx={{ mt: 0.5, fontStyle: 'italic' }}>
              Stars only, no words.
            </Typography>
          )
        )}
      </Box>

      {r.reply && (
        <Box
          sx={(t) => ({
            p: 1.5,
            borderRadius: 2,
            borderLeft: 3,
            borderColor: 'secondary.main',
            bgcolor:
              t.palette.mode === 'dark'
                ? alpha(t.palette.text.primary, 0.04)
                : alpha(t.palette.secondary.main, 0.07),
          })}
        >
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            {r.vendor.name} replied · {fullTime(r.reply.at)}
          </Typography>
          <Typography
            variant="body2"
            sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
          >
            {r.reply.body}
          </Typography>
        </Box>
      )}

      <Divider />
      <Section title="Reports">
        {detail.data ? (
          <ReviewReportList reports={detail.data.reports} />
        ) : detail.error ? (
          <Alert severity="error">{rpcErrorMessage(detail.error, MODERATION_ERRORS)}</Alert>
        ) : (
          <Skeleton variant="rounded" height={72} />
        )}
      </Section>

      <Divider />
      <Section title="Decision">
        <ReviewDecision
          key={`${r.id}-${r.status}`}
          row={r}
          busy={moderate.isPending}
          error={moderate.error ? rpcErrorMessage(moderate.error, MODERATION_ERRORS) : null}
          onDecide={decide}
        />
      </Section>

      <Divider />
      <Section title="History">
        {detail.data ? (
          <ReviewHistory entries={detail.data.history} />
        ) : (
          <Skeleton variant="rounded" height={40} />
        )}
      </Section>
    </Paper>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: 'block', fontWeight: 700, lineHeight: 1.6, mb: 1 }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}
