import { useState } from 'react';
import { Alert, Box, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import RestoreRounded from '@mui/icons-material/RestoreRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import { NOTE_PRESETS, type AdminReview, type ModerationAction } from '../../schema';

type Props = {
  row: AdminReview;
  busy: boolean;
  error: string | null;
  onDecide: (action: ModerationAction, note: string) => void;
};

/**
 * The decision, as one `moderate_review` call (user's choices, 2026-12-20):
 *   Keep    — published with open reports: closes them, the review stays.
 *   Hide    — off the profile, reversible. Needs a note.
 *   Remove  — taken down. Needs a note.
 *   Restore — a hidden or removed review goes back on the profile.
 *
 * The note is shared by Hide and Remove, because the client reads it either
 * way; ready-made sentences are one tap. Restore and Keep need no note.
 * Buttons are 48px+ tall, so they are thumb targets on a phone.
 */
export default function ReviewDecision({ row, busy, error, onDecide }: Props) {
  const [note, setNote] = useState('');
  const noteOk = note.trim().length >= 3;
  const canHide = row.status === 'published' || row.status === 'pending';
  const canRemove = row.status !== 'removed';
  const canRestore = row.status === 'hidden' || row.status === 'removed';
  const canKeep = row.status === 'published' && row.open_reports > 0;

  return (
    <Stack spacing={1.75}>
      {canRestore && (
        <Button
          variant="contained"
          color="success"
          disableElevation
          startIcon={<RestoreRounded />}
          disabled={busy}
          onClick={() => onDecide('restore', note)}
          sx={{ minHeight: 48, alignSelf: 'flex-start', px: 3, fontWeight: 700 }}
        >
          Restore to the profile
        </Button>
      )}

      {canKeep && (
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<CheckRounded />}
          disabled={busy}
          onClick={() => onDecide('keep', note)}
          sx={{ minHeight: 48, alignSelf: 'flex-start', px: 3, fontWeight: 700 }}
        >
          Keep it up and close the reports
        </Button>
      )}

      {(canHide || canRemove) && (
        <Box>
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.75 }}>
            Take it off the profile
          </Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 0.75, mb: 1.25 }}>
            {NOTE_PRESETS.map((p) => (
              <Chip
                key={p}
                label={p}
                variant={note === p ? 'filled' : 'outlined'}
                color={note === p ? 'secondary' : 'default'}
                onClick={() => setNote(p)}
                disabled={busy}
                sx={{ height: 'auto', py: 0.5, '& .MuiChip-label': { whiteSpace: 'normal' } }}
              />
            ))}
          </Stack>
          <TextField
            label="Note the client will read"
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            multiline
            minRows={2}
            fullWidth
            helperText="Needed to hide or remove. One plain sentence about the review."
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 1.5 }}>
            {canHide && (
              <Button
                variant="outlined"
                color="warning"
                startIcon={<VisibilityOffOutlined />}
                disabled={busy || !noteOk}
                onClick={() => onDecide('hide', note)}
                sx={{ minHeight: 48, px: 3, fontWeight: 700 }}
              >
                Hide review
              </Button>
            )}
            {canRemove && (
              <Button
                variant="contained"
                color="error"
                disableElevation
                startIcon={<DeleteOutlineRounded />}
                disabled={busy || !noteOk}
                onClick={() => onDecide('remove', note)}
                sx={{ minHeight: 48, px: 3, fontWeight: 700 }}
              >
                Remove review
              </Button>
            )}
          </Stack>
        </Box>
      )}

      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}
