'use client';
import { Alert } from '@mui/material';
import { heldExplanation } from '../schema/copy';
import type { PostStatus } from '../types';

/**
 * What the AUTHOR sees on their own post when it is not public. Nobody else
 * ever receives a non-published post, so this never shows to others.
 */
export function PostStatusNotice({
  status,
  heldReasons,
  statusReason,
  canEdit,
  editMinutes,
}: {
  status: PostStatus;
  heldReasons: string[];
  statusReason: string | null;
  canEdit?: boolean;
  editMinutes?: number;
}) {
  if (status === 'published') return null;
  if (status === 'removed') {
    return (
      <Alert severity="error" variant="outlined">
        <strong>Removed by Sinnapi.</strong> {statusReason ? `Reason: ${statusReason}. ` : ''}Only
        you can see this. If you think this is a mistake, message Sinnapi support.
      </Alert>
    );
  }
  if (status === 'hidden') {
    return (
      <Alert severity="warning" variant="outlined">
        <strong>Hidden while Sinnapi reviews reports.</strong> Only you can see it for now. We will
        let you know the outcome.
      </Alert>
    );
  }
  return (
    <Alert severity="warning" variant="outlined" role="status">
      {heldExplanation(heldReasons)}
      {canEdit && editMinutes ? ` You can edit it for ${editMinutes} minutes after posting.` : ''}
    </Alert>
  );
}
