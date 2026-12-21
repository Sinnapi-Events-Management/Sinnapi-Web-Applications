import { memo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, Link, Paper, Stack, Tooltip, Typography } from '@sinnapi/ui';
import { RatingValue } from '@sinnapi/ui/reviews';
import { formatDate, formatRelative } from '@/lib/config';
import { useStartConversation } from '@/hooks/messaging/useStartConversation';
import ReviewResponse from '@/components/reviews/organisms/ReviewResponse';
import type { ReviewRow } from '../../schema';
import ReviewStatusPill from '../atoms/ReviewStatusPill';
import ReviewCardMenu from './ReviewCardMenu';
import ReportReviewDialog from './ReportReviewDialog';

/** Two initials from a name, so a missing avatar is still identifiably a person. */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

const AVATAR = { xs: 40, sm: 44 };

/**
 * One review, read in the order a vendor triages it: who and how well, which
 * job, what they said, then what is owed back (redesigned 2026-12-20).
 *
 * A review waiting for a reply has a gold edge. That one mark is what turns a
 * uniform stack into a queue: the work can be found by scanning the margin. It
 * follows `needsReply`, so a review moderation pulled is never marked urgent.
 * A review clients cannot see is legible but faded, the portal's "not live"
 * look.
 *
 * The client's words are a quote, then the reply block from the shared
 * `ReviewResponse` (the booking page uses the same one). The event and
 * booking code tell the vendor which job this was without leaving the page.
 *
 * On phones the body uses the full card width with no indent, and the status
 * tag drops under the meta line rather than squeezing the name.
 */
function ReviewCard({ row }: { row: ReviewRow }) {
  const chat = useStartConversation();
  const [reporting, setReporting] = useState(false);
  const meta = [row.eventTitle, row.eventDate ? formatDate(row.eventDate) : null].filter(Boolean);

  return (
    <Paper
      component="article"
      variant="outlined"
      aria-label={`Review from ${row.reviewer}, ${row.rating} out of 5`}
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        borderColor: row.needsReply ? 'secondary.light' : 'divider',
        opacity: row.isPublic ? 1 : 0.8,
      }}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Avatar
          src={row.avatarUrl ?? undefined}
          alt=""
          sx={{ width: AVATAR, height: AVATAR, flexShrink: 0, fontWeight: 700, fontSize: '0.9rem' }}
        >
          {initials(row.reviewer)}
        </Avatar>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 600, lineHeight: 1.3 }}>
            {row.reviewer}
          </Typography>

          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: 'wrap', rowGap: 0.25, mt: 0.25 }}
          >
            <RatingValue rating={row.rating} withLabel />
            <Tooltip title={formatDate(row.createdAt)}>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                · {formatRelative(row.createdAt)}
                {row.editedAt ? ' · changed' : ''}
              </Typography>
            </Tooltip>
          </Stack>

          {(meta.length > 0 || row.referenceNo) && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
            >
              {meta.join(' · ')}
              {meta.length > 0 && row.referenceNo && ' · '}
              {row.referenceNo && row.bookingId && (
                <Link
                  component={RouterLink}
                  to={`/bookings/${row.bookingId}`}
                  color="inherit"
                  underline="hover"
                  sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', letterSpacing: 0.3 }}
                >
                  {row.referenceNo}
                </Link>
              )}
            </Typography>
          )}

          <Box sx={{ display: { xs: 'block', sm: 'none' }, mt: 0.75 }}>
            <ReviewStatusPill row={row} />
          </Box>
        </Box>

        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <ReviewStatusPill row={row} />
          </Box>
          <ReviewCardMenu
            row={row}
            onMessage={() => void chat.messageClient(row.clientId)}
            isOpeningChat={chat.isBusy}
            onReport={() => setReporting(true)}
          />
        </Stack>
      </Stack>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <Stack spacing={1.75} sx={{ mt: 1.75, pl: { xs: 0, sm: `${AVATAR.sm + 12}px` } }}>
        {row.title || row.body ? (
          <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: 'divider' }}>
            {row.title && (
              <Typography variant="subtitle2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                {row.title}
              </Typography>
            )}
            {/* `pre-wrap`: clients write in paragraphs. */}
            {row.body && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: row.title ? 0.25 : 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
              >
                {row.body}
              </Typography>
            )}
          </Box>
        ) : (
          // A bare rating is a complete review (one tap in the client portal),
          // so the empty case is said rather than left as a gap.
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            Rated without writing anything.
          </Typography>
        )}

        <ReviewResponse
          reviewId={row.id}
          existing={row.reply ?? undefined}
          repliedAt={row.replyAt}
          rating={row.rating}
          clientName={row.reviewer}
        />

        {chat.error && (
          <Typography variant="body2" color="error">
            {chat.error}
          </Typography>
        )}
      </Stack>

      {reporting && (
        <ReportReviewDialog row={row} open={reporting} onClose={() => setReporting(false)} />
      )}
    </Paper>
  );
}

export default memo(ReviewCard);
