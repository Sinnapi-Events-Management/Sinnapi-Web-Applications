import { memo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, Button, Link, Paper, Stack, Typography } from '@sinnapi/ui';
import StorefrontIcon from '@mui/icons-material/Storefront';
import StarOutlineRounded from '@mui/icons-material/StarOutlineRounded';
import EditNoteRounded from '@mui/icons-material/EditNoteRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import {
  RatingValue,
  StarRateRow,
  VendorReplyNote,
  editBlockedReason,
  type ReviewQueueRow,
} from '@sinnapi/ui/reviews';
import { formatDate } from '@/lib/config';
import { useStartConversation } from '@/hooks/messaging/useStartConversation';
import type { ReviewRowStatus } from '../../schema';
import ReviewStatusPill from '../atoms/ReviewStatusPill';
import ReviewWords from '../atoms/ReviewWords';
import ReviewCardMenu from './ReviewCardMenu';

type Props = {
  row: ReviewQueueRow;
  status: ReviewRowStatus;
  /** The big stars are open for changing an existing rating. */
  isChanging: boolean;
  /** Saves the tapped rating against this booking, immediately. */
  onRate: (row: ReviewQueueRow, rating: number) => void;
  /** Opens the shared composer for the headline and words. */
  onAddWords: (row: ReviewQueueRow) => void;
  onStartChange: (row: ReviewQueueRow) => void;
  onCancelChange: () => void;
  isSaving?: boolean;
  /** Saved during this visit, so the card confirms it. */
  justSaved?: boolean;
  /** This row's failed write, already a sentence. */
  error?: string | null;
};

/** Avatar width per breakpoint; the body lines up with the name beside it. */
const AVATAR = { xs: 40, sm: 48 };

/**
 * One booking on My ratings (redesigned 2026-12-20).
 *
 * TWO LOOKS, ONE CARD. A row waiting for its first rating shows the big
 * one-tap stars: tapping one saves it, the flow clients asked for
 * (see the reviews kit). A rated row shows the same compact stars whether it
 * can still change or not, so rated cards no longer sit in two star sizes side
 * by side. "Change rating" opens the big stars inline for one tap and folds
 * them back once it saves.
 *
 * Status is a tag in the header, the review's words come before the buttons
 * that change them, and the vendor's reply hangs off the bottom in the shared
 * `VendorReplyNote`. Trips elsewhere (booking, vendor, chat) live in the •••
 * menu.
 *
 * On phones the body uses the card's full width, with no indent under the
 * avatar, so the five big stars fit on a 320px screen. From `sm` it lines up
 * with the vendor's name.
 */
function ReviewQueueCard({
  row,
  status,
  isChanging,
  onRate,
  onAddWords,
  onStartChange,
  onCancelChange,
  isSaving = false,
  justSaved = false,
  error,
}: Props) {
  const chat = useStartConversation();
  const vendorName = row.vendor_name ?? 'Vendor';
  const bigStars = status === 'waiting' || status === 'just-rated' || isChanging;
  const wordsLabel = row.review_title || row.review_body ? 'Edit your words' : 'Add a few words';
  const ratedOn = row.review_edited_at ?? row.review_created_at;

  return (
    <Paper
      component="article"
      variant="outlined"
      aria-label={`${vendorName}, ${row.reference_no ?? 'booking'}`}
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        transition: 'border-color .15s ease',
        // Waiting rows get a faint gold edge: the one thing on the page to do.
        borderColor: status === 'waiting' ? 'secondary.light' : 'divider',
      }}
    >
      {/* ── Header: who, which job, where it stands ─────────────────────── */}
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Avatar
          src={row.vendor_image_url ?? undefined}
          alt=""
          sx={{ width: AVATAR, height: AVATAR, bgcolor: 'action.hover', color: 'text.secondary' }}
        >
          <StorefrontIcon fontSize="small" />
        </Avatar>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.3 }} noWrap>
            {row.vendor_slug ? (
              <Link
                component={RouterLink}
                to={`/discover/vendors/${row.vendor_slug}`}
                color="inherit"
                underline="hover"
              >
                {vendorName}
              </Link>
            ) : (
              vendorName
            )}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
          >
            {[row.event_title, row.event_date ? formatDate(row.event_date) : null]
              .filter(Boolean)
              .join(' · ')}
            {(row.event_title || row.event_date) && ' · '}
            <Link
              component={RouterLink}
              to={`/bookings/${row.booking_id}`}
              color="inherit"
              underline="hover"
              sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', letterSpacing: 0.3 }}
            >
              {row.reference_no ?? row.booking_id.slice(0, 8)}
            </Link>
          </Typography>

          {/* Phones: the tag drops under the meta line instead of squeezing the name. */}
          <Box sx={{ display: { xs: 'block', sm: 'none' }, mt: 0.75 }}>
            <ReviewStatusPill status={status} />
          </Box>
        </Box>

        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <ReviewStatusPill status={status} />
          </Box>
          <ReviewCardMenu
            row={row}
            onMessage={() => void chat.messageVendor(row.vendor_id)}
            isOpeningChat={chat.isBusy}
          />
        </Stack>
      </Stack>

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <Stack spacing={1.5} sx={{ mt: 1.5, pl: { xs: 0, sm: `${AVATAR.sm + 12}px` } }}>
        {bigStars ? (
          <Box>
            <StarRateRow
              value={row.rating}
              onRate={(rating) => onRate(row, rating)}
              isSaving={isSaving}
              justSaved={justSaved && !isChanging}
              // While changing, the words have their own button below.
              onAddWords={isChanging ? undefined : () => onAddWords(row)}
              addWordsLabel={wordsLabel}
              error={error}
            />
            {isChanging && (
              <Button size="small" color="inherit" onClick={onCancelChange} sx={{ mt: 0.5 }}>
                Keep {row.rating} {row.rating === 1 ? 'star' : 'stars'}
              </Button>
            )}
          </Box>
        ) : (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: 'wrap', rowGap: 0.5 }}
          >
            <RatingValue rating={row.rating} size="medium" withLabel />
            {ratedOn && (
              <Typography variant="caption" color="text.secondary">
                · {row.review_edited_at ? 'Changed' : 'Rated'} {formatDate(ratedOn)}
              </Typography>
            )}
            {justSaved && (
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <CheckCircleRounded sx={{ fontSize: 16, color: 'success.main' }} />
                <Typography variant="caption" color="text.secondary">
                  Saved
                </Typography>
              </Stack>
            )}
          </Stack>
        )}

        <ReviewWords title={row.review_title} body={row.review_body} />

        {/* Buttons that change the rating come after what they change. */}
        {status === 'editable' && !isChanging && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', ml: -0.75 }}>
            <Button
              size="small"
              startIcon={<StarOutlineRounded />}
              onClick={() => onStartChange(row)}
            >
              Change rating
            </Button>
            <Button size="small" startIcon={<EditNoteRounded />} onClick={() => onAddWords(row)}>
              {wordsLabel}
            </Button>
          </Stack>
        )}
        {status === 'editable' && isChanging && (
          <Box sx={{ ml: -0.75 }}>
            <Button size="small" startIcon={<EditNoteRounded />} onClick={() => onAddWords(row)}>
              {wordsLabel}
            </Button>
          </Box>
        )}

        {status === 'taken-down' && (
          <Typography variant="body2" color="text.secondary">
            {editBlockedReason({ status: row.review_status, isLocked: row.is_locked })}
          </Typography>
        )}

        {row.reply_body?.trim() && (
          <VendorReplyNote
            body={row.reply_body}
            vendorName={row.vendor_name}
            repliedAt={row.reply_at}
            vendorAvatar={row.vendor_image_url}
          />
        )}

        {chat.error && (
          <Typography variant="body2" color="error">
            {chat.error}
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}

export default memo(ReviewQueueCard);
