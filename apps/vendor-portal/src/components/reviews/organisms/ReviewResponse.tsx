import { useState } from 'react';
import { alpha, Box, Button, Stack, Typography } from '@sinnapi/ui';
import ReplyOutlinedIcon from '@mui/icons-material/ReplyOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import { formatDate } from '@/lib/config';
import ReviewResponseEditor from '../molecules/ReviewResponseEditor';

type Props = {
  reviewId: string;
  /** The vendor's existing public reply, if they have already responded. */
  existing?: string;
  /** When they replied (their edit date if they changed it since). */
  repliedAt?: string | null;
  /** The client's score, which picks the starter lines in the editor. */
  rating?: number | null;
  /** The client's name, so a starter can greet them. */
  clientName?: string | null;
};

/**
 * A review's reply: the published reply, a prompt to write one, or the editor.
 * Shared by the Reviews page and the booking's review card, so the portal has
 * one reply form (polished 2026-12-20: date on the reply, starter lines, a
 * clearer lock note).
 *
 * The published reply sits on its own tinted surface with a gold rule, because
 * it is the one block on the card the vendor wrote. Without that a two-line
 * review and a two-line reply read as one paragraph from one person.
 *
 * THE LOCK NOTE IS NOT DECORATION. Replying closes the client's edit window
 * (`review_is_locked` is derived from this row), so a vendor who answers a 2★
 * review has also made it permanent. It is said once, before the first reply.
 */
export default function ReviewResponse({
  reviewId,
  existing,
  repliedAt,
  rating,
  clientName,
}: Props) {
  const [open, setOpen] = useState(false);

  if (open)
    return (
      <ReviewResponseEditor
        reviewId={reviewId}
        existing={existing}
        rating={rating}
        clientName={clientName}
        onCancel={() => setOpen(false)}
        onSuccess={() => setOpen(false)}
      />
    );

  if (existing)
    return (
      <Box
        sx={{
          p: { xs: 1.5, sm: 2 },
          borderRadius: 2,
          borderLeft: 3,
          borderColor: 'secondary.main',
          // A soft gold wash on the light canvas; a neutral lift on charcoal,
          // where gold at low alpha turns brown. The gold rule keeps the accent.
          bgcolor: (theme) =>
            theme.palette.mode === 'dark'
              ? alpha(theme.palette.text.primary, 0.04)
              : alpha(theme.palette.secondary.main, 0.07),
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
          sx={{ mb: 0.5 }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
            Your reply
            {repliedAt && (
              <Box component="span" sx={{ fontWeight: 400 }}>
                {' '}
                · {formatDate(repliedAt)}
              </Box>
            )}
          </Typography>
          <Button
            size="small"
            startIcon={<EditOutlinedIcon />}
            onClick={() => setOpen(true)}
            sx={{ flexShrink: 0 }}
          >
            Edit
          </Button>
        </Stack>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {existing}
        </Typography>
      </Box>
    );

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={{ xs: 1, sm: 2 }}
      alignItems={{ xs: 'stretch', sm: 'center' }}
    >
      <Button
        variant="contained"
        startIcon={<ReplyOutlinedIcon />}
        onClick={() => setOpen(true)}
        // Full width on a phone: the one action on the card is a thumb target.
        sx={{ flexShrink: 0, width: { xs: '100%', sm: 'auto' } }}
      >
        Reply
      </Button>
      <Stack direction="row" spacing={0.75} alignItems="flex-start">
        <LockOutlined sx={{ fontSize: 16, color: 'text.secondary', mt: '2px' }} />
        <Typography variant="caption" color="text.secondary">
          Your reply is public. Once you reply, the client can no longer change their rating.
        </Typography>
      </Stack>
    </Stack>
  );
}
