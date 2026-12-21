import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
} from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { useRestrictPosting } from '../../hooks/postsModerationApi';
import {
  MODERATION_ERRORS,
  RESTRICT_DURATIONS,
  SCOPE_LABEL,
  type ModerationAccount,
  type RestrictionScope,
} from '../../schema';

/**
 * Stop an account posting, commenting or both, for a while or until lifted.
 * Replaces any restriction it already has. The reason is kept in the audit
 * log and shown to the person if they try to post.
 */
export default function RestrictDialog({
  account,
  onClose,
  onDone,
}: {
  account: ModerationAccount;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const restrict = useRestrictPosting();
  const [scope, setScope] = useState<RestrictionScope>('all');
  const [days, setDays] = useState<string>('7');
  const [reason, setReason] = useState('');
  const name = account.name ?? 'this account';

  const submit = () =>
    restrict.mutate(
      {
        profileId: account.profile_id,
        scope,
        days: days === 'none' ? null : Number(days),
        reason: reason.trim(),
      },
      { onSuccess: () => onDone(`${name} is stopped from ${SCOPE_LABEL[scope].toLowerCase()}.`) },
    );

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="restrict-title">
      <DialogTitle id="restrict-title">Stop {name} posting</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {account.active_restriction && (
          <Alert severity="info">This replaces the restriction the account already has.</Alert>
        )}
        <FormControl>
          <FormLabel id="restrict-scope">What to stop</FormLabel>
          <RadioGroup
            aria-labelledby="restrict-scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as RestrictionScope)}
          >
            {(Object.keys(SCOPE_LABEL) as RestrictionScope[]).map((s) => (
              <FormControlLabel
                key={s}
                value={s}
                control={<Radio color="secondary" />}
                label={SCOPE_LABEL[s]}
              />
            ))}
          </RadioGroup>
        </FormControl>
        <FormControl>
          <FormLabel id="restrict-days">For how long</FormLabel>
          <RadioGroup
            row
            aria-labelledby="restrict-days"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          >
            {RESTRICT_DURATIONS.map((d) => (
              <FormControlLabel
                key={d.label}
                value={d.days == null ? 'none' : String(d.days)}
                control={<Radio color="secondary" />}
                label={d.label}
              />
            ))}
          </RadioGroup>
        </FormControl>
        <TextField
          label="Reason"
          helperText="The person sees this if they try to post."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          multiline
          minRows={2}
          inputProps={{ maxLength: 300 }}
        />
        {restrict.error && (
          <Alert severity="error">{rpcErrorMessage(restrict.error, MODERATION_ERRORS)}</Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          disableElevation
          disabled={reason.trim().length < 3 || restrict.isPending}
          onClick={submit}
        >
          Stop posting
        </Button>
      </DialogActions>
    </Dialog>
  );
}
