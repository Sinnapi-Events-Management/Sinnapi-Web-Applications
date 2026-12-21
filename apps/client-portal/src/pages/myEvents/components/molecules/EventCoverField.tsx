import { useRef } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@sinnapi/ui';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import { PROFILE_IMAGE_ACCEPT } from '@sinnapi/ui/profile';
import type { MyEventModel } from '@/lib/types';
import { useEventCover } from '../../hooks/useEventCover';
import EventCover from './EventCover';

type Props = { event: MyEventModel };

/**
 * The cover photo in the edit drawer, shown at the card's own shape so the
 * client sees exactly the crop the grid will use. It saves the moment a file
 * is picked, separately from the form below (the caption says so), because
 * an upload is not something to lose by pressing Cancel.
 */
export default function EventCoverField({ event }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const cover = useEventCover(event);

  return (
    <Box component="section">
      <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mb: 1.5 }}>
        <Typography variant="subtitle2" fontWeight={700}>
          Cover photo
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Saves straight away
        </Typography>
      </Stack>

      <Box
        sx={{
          borderRadius: 2,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          position: 'relative',
        }}
      >
        <EventCover
          coverUrl={cover.displayUrl}
          occasion={event.event_type?.key ?? event.event_type?.name ?? null}
        />
        {cover.busy && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'rgba(255,255,255,.5)',
            }}
          >
            <CircularProgress size={28} />
          </Box>
        )}
      </Box>

      <input
        ref={input}
        type="file"
        accept={PROFILE_IMAGE_ACCEPT}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void cover.upload(file);
        }}
      />

      <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
        <Button
          size="small"
          variant="outlined"
          startIcon={<AddPhotoAlternateOutlined />}
          disabled={cover.busy}
          onClick={() => input.current?.click()}
        >
          {event.cover_image_url ? 'Change photo' : 'Add photo'}
        </Button>
        {event.cover_image_url && (
          <Button
            size="small"
            color="inherit"
            startIcon={<DeleteOutlineRounded />}
            disabled={cover.busy}
            onClick={() => void cover.remove()}
          >
            Remove
          </Button>
        )}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
        JPG, PNG or WebP up to {cover.maxSizeMb} MB. A wide photo of the venue or theme works best.
      </Typography>
      {cover.error && (
        <Alert severity="error" sx={{ mt: 1 }} onClose={cover.clearError}>
          {cover.error}
        </Alert>
      )}
    </Box>
  );
}
