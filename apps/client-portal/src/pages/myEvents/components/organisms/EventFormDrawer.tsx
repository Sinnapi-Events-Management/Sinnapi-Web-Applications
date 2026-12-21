import { useMemo } from 'react';
import { Alert, Box, Divider, Drawer, IconButton, Stack, Typography } from '@sinnapi/ui';
import CloseIcon from '@mui/icons-material/Close';
import type { MyEventModel } from '@/lib/types';
import { BLANK_EVENT, valuesFromEvent, type EventFormValues } from '../../schema';
import type { EventDrawerMode } from '../../hooks/useEventFormDrawer';
import EventForm from '../molecules/EventForm';
import EventCoverField from '../molecules/EventCoverField';

type Props = {
  mode: EventDrawerMode | null;
  /**
   * The edited event as the list has it now. The form seeds from the snapshot
   * taken when the drawer opened (a refetch must not wipe what is being
   * typed), but the cover saves on its own and has to follow the live row.
   */
  liveEvent: MyEventModel | null;
  busy: boolean;
  /** Save failure, surfaced above the fields so it survives a scroll. */
  err: string | null;
  onClose: () => void;
  onSave: (values: EventFormValues) => Promise<boolean>;
};

const COPY = {
  create: {
    title: 'Post an event',
    subtitle: 'Share your event so vendors can express interest.',
    submit: 'Post event',
    busy: 'Posting…',
  },
  edit: {
    title: 'Edit event',
    subtitle: 'Changes show to vendors straight away.',
    submit: 'Save changes',
    busy: 'Saving…',
  },
};

/**
 * Right-hand drawer for posting or editing an event, full screen on phones.
 * Unmounts on close (MUI default), so the next open starts clean rather than
 * from an abandoned draft. The backdrop is inert while a save is in flight.
 */
export default function EventFormDrawer({ mode, liveEvent, busy, err, onClose, onSave }: Props) {
  const kind = mode?.kind ?? 'create';
  const copy = COPY[kind];
  const snapshot = mode?.kind === 'edit' ? mode.event : null;
  // Keyed on the snapshot: `useZodForm` re-seeds whenever `values` changes
  // identity, so a fresh object per render would reset the form mid-typing.
  const seed = useMemo(() => (snapshot ? valuesFromEvent(snapshot) : BLANK_EVENT), [snapshot]);

  return (
    <Drawer
      anchor="right"
      open={mode !== null}
      onClose={busy ? undefined : onClose}
      PaperProps={{
        sx: { width: { xs: '100%', sm: 520 }, display: 'flex', flexDirection: 'column' },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: { xs: 2, sm: 3 }, py: 2, pt: 'max(16px, env(safe-area-inset-top))' }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700} noWrap>
            {copy.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="p">
            {copy.subtitle}
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={busy} aria-label="Close" edge="end">
          <CloseIcon />
        </IconButton>
      </Stack>
      <Divider />

      {err && (
        <Alert severity="error" sx={{ mx: { xs: 2, sm: 3 }, mt: 2 }}>
          {err}
        </Alert>
      )}

      {mode && (
        <EventForm
          key={snapshot?.id ?? 'new'}
          values={seed}
          busy={busy}
          submitLabel={copy.submit}
          submittingLabel={copy.busy}
          requireDirty={kind === 'edit'}
          allowPastDate={kind === 'edit'}
          before={kind === 'edit' && liveEvent ? <EventCoverField event={liveEvent} /> : undefined}
          onCancel={onClose}
          onSave={onSave}
        />
      )}
    </Drawer>
  );
}
