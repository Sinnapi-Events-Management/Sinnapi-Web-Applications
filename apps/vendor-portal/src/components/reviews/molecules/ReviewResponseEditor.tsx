import { Alert, Box, Button, Chip, Stack, Typography } from '@sinnapi/ui';
import { ControlledField } from '@sinnapi/ui/forms';
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined';
import { useReviewResponseForm } from '../hooks/useReviewResponseForm';
import { replyStartersFor } from '../schema/replyStarters';

/** `reviewResponseSchema` caps a reply at this many characters. */
const MAX = 1000;
const MIN = 10;

type Props = {
  reviewId: string;
  /** The current response, when the vendor is editing rather than writing. */
  existing?: string;
  /** The client's score, which picks the starter lines. */
  rating?: number | null;
  /** The client's name, so a starter can greet them. */
  clientName?: string | null;
  onCancel: () => void;
  onSuccess: () => void;
};

/**
 * The reply editor. Mounted only while open, so cancelling discards the draft.
 *
 * Starter lines (picked by score) sit above the box on a first reply only. By
 * the time a vendor edits a reply they have their own words. A tap puts the
 * line in the box to be changed, never sends it. A character count appears
 * near the limit and below the minimum, the two moments it matters.
 */
export default function ReviewResponseEditor({
  reviewId,
  existing,
  rating,
  clientName,
  onCancel,
  onSuccess,
}: Props) {
  const { control, error, busy, submit, applyStarter, length } = useReviewResponseForm(
    reviewId,
    existing,
    onSuccess,
  );
  const starters = existing ? [] : replyStartersFor(rating, clientName);

  return (
    <Stack component="form" onSubmit={submit} noValidate spacing={1.25}>
      {error && <Alert severity="error">{error}</Alert>}

      {starters.length > 0 && (
        <Box>
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.75 }}>
            <AutoAwesomeOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Start with
            </Typography>
          </Stack>
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {starters.map((starter) => (
              <Chip
                key={starter.label}
                label={starter.label}
                variant="outlined"
                onClick={() => applyStarter(starter.text)}
                disabled={busy}
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Stack>
        </Box>
      )}

      <ControlledField
        name="body"
        control={control}
        label="Your reply"
        placeholder="Write a reply… (emoji welcome 🙂)"
        multiline
        minRows={3}
        autoFocus
      />

      <Stack
        direction={{ xs: 'column-reverse', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={1}
      >
        <Stack direction="row" spacing={1}>
          <Button
            type="submit"
            variant="contained"
            disabled={busy}
            sx={{ flex: { xs: 1, sm: 'none' } }}
          >
            {busy ? 'Saving…' : existing ? 'Save changes' : 'Post reply'}
          </Button>
          <Button color="inherit" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        </Stack>
        {(length < MIN || length > MAX - 150) && (
          <Typography
            variant="caption"
            color={length > MAX ? 'error' : 'text.secondary'}
            sx={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            {length < MIN ? `At least ${MIN} letters` : `${length} / ${MAX}`}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}
