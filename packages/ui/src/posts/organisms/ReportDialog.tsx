'use client';
import { useEffect, useState } from 'react';
import {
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
  Typography,
} from '@mui/material';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import { useReport } from '../hooks/postsApi';
import { POST_ERRORS, REPORT_REASONS } from '../schema/copy';
import type { ReportReason } from '../types';

/** Report a post or a comment. One report per person; the author is not told who. */
export function ReportDialog({
  open,
  target,
  id,
  onClose,
}: {
  open: boolean;
  target: 'post' | 'comment';
  id: string;
  onClose: () => void;
}) {
  const { notify } = usePostsContext();
  const report = useReport();
  const [reason, setReason] = useState<ReportReason>('off_platform');
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (open) {
      setReason('off_platform');
      setDetails('');
    }
  }, [open]);

  const submit = () =>
    report.mutate(
      { target, id, reason, details: details.trim() },
      {
        onSuccess: () => {
          notify.success('Thanks. Sinnapi will review it.');
          onClose();
        },
        onError: (e) => notify.error(rpcErrorMessage(e, POST_ERRORS)),
      },
    );

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="report-title">
      <DialogTitle id="report-title">Report this {target}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography color="text.secondary">
          Sinnapi reviews every report. The person won’t know it was you.
        </Typography>
        <FormControl>
          <FormLabel id="report-reason">Why are you reporting it?</FormLabel>
          <RadioGroup
            aria-labelledby="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 0.5,
              mt: 1,
            }}
          >
            {REPORT_REASONS.map((r) => (
              <FormControlLabel
                key={r.value}
                value={r.value}
                control={<Radio color="secondary" />}
                label={r.label}
                sx={{
                  m: 0,
                  pr: 1,
                  border: 1,
                  borderRadius: 2,
                  borderColor: reason === r.value ? 'secondary.main' : 'divider',
                  minHeight: 48,
                }}
              />
            ))}
          </RadioGroup>
        </FormControl>
        <TextField
          label="Tell us more (optional)"
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
          multiline
          minRows={2}
          helperText="For example: they asked you to send a deposit to a personal number."
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Cancel
        </Button>
        <Button onClick={submit} variant="contained" disabled={report.isPending}>
          Send report
        </Button>
      </DialogActions>
    </Dialog>
  );
}
