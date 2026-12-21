import { Alert, ConfirmDialog, Stack, Typography } from '@sinnapi/ui';
import type { LifecycleIntent } from '../../hooks/useEventLifecycle';

type Props = {
  intent: LifecycleIntent | null;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

const COPY = {
  close: {
    title: 'Close this event?',
    body: 'Vendors will stop seeing it and can no longer express interest. Bookings and quotes you already have stay exactly as they are. You can reopen it any time.',
    confirm: 'Close event',
    destructive: false,
  },
  reopen: {
    title: 'Reopen this event?',
    body: 'Vendors will be able to see it and express interest again.',
    confirm: 'Reopen event',
    destructive: false,
  },
  delete: {
    title: 'Delete this event?',
    body: 'It disappears from your events and from vendors. An event that already has bookings or quotes can’t be deleted; close it instead.',
    confirm: 'Delete event',
    destructive: true,
  },
};

/** One confirmation for close, reopen and delete, worded for each. */
export default function EventLifecycleDialog({ intent, busy, error, onConfirm, onCancel }: Props) {
  const copy = COPY[intent?.kind ?? 'close'];
  return (
    <ConfirmDialog
      open={intent !== null}
      title={copy.title}
      description={
        <Stack spacing={1.5} component="span">
          <Typography component="span" variant="body2" fontWeight={700} color="text.primary">
            {intent?.event.title}
          </Typography>
          <Typography component="span" variant="body2">
            {copy.body}
          </Typography>
          {error && (
            <Alert severity="error" component="span">
              {error}
            </Alert>
          )}
        </Stack>
      }
      confirmLabel={copy.confirm}
      destructive={copy.destructive}
      loading={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
