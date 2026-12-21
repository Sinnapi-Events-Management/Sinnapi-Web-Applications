import { useRef } from 'react';
import { Box, ButtonBase, CircularProgress, Tooltip } from '@sinnapi/ui';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';
import { PROFILE_IMAGE_ACCEPT } from '@sinnapi/ui/profile';
import type { MyEventModel } from '@/lib/types';
import { useEventCover } from '../../hooks/useEventCover';

type Props = { event: MyEventModel };

/**
 * "Add cover" on a card that has no photo yet: one tap to the file picker,
 * uploaded straight away. Changing or removing a cover lives in the edit
 * drawer, where there is room to show it large. A failed upload turns the
 * button red with "Try again", and the tooltip carries the reason.
 */
export default function EventCoverQuickAdd({ event }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const cover = useEventCover(event);

  return (
    <>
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
      <Tooltip title={cover.error ?? 'Add a cover photo'}>
        <ButtonBase
          onClick={() => {
            cover.clearError();
            input.current?.click();
          }}
          disabled={cover.busy}
          aria-label={`Add a cover photo for ${event.title}`}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1.25,
            height: 30,
            borderRadius: 999,
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#1A1320',
            bgcolor: 'rgba(255,255,255,.85)',
            border: '1px dashed',
            borderColor: cover.error ? 'error.main' : 'rgba(26, 19, 32, .25)',
            '&:hover': { bgcolor: '#FFFFFF' },
          }}
        >
          {cover.busy ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <AddPhotoAlternateOutlined sx={{ fontSize: 16 }} />
          )}
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {cover.busy ? 'Uploading…' : cover.error ? 'Try again' : 'Add cover'}
          </Box>
        </ButtonBase>
      </Tooltip>
    </>
  );
}
