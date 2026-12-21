import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@sinnapi/ui';
import { REPORT_REASONS, type ReportReason, type ReviewRow } from '../../schema';
import { useReportReview } from '../../hooks/useReportReview';

type Props = {
  row: ReviewRow;
  open: boolean;
  onClose: () => void;
};

/**
 * Report one review to Sinnapi (user's choice, 2026-12-20: vendors report
 * reviews of their own business). A reason is required; a few words are
 * optional, and required only for "Something else", where the reason alone
 * says nothing.
 *
 * It says plainly what happens next, because a vendor who reports a 1★
 * review expects it to disappear: it stays up until a moderator decides.
 * Full screen on phones.
 */
export default function ReportReviewDialog({ row, open, onClose }: Props) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const report = useReportReview(onClose);

  const needsDetails = reason === 'other' && details.trim().length < 3;
  const close = () => {
    if (report.busy) return;
    report.clearError();
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm" fullScreen={phone}>
      <DialogTitle sx={{ fontWeight: 700 }}>Report this review</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Sinnapi will check {row.reviewer}&rsquo;s review. It stays on your profile until we
          decide, and we will tell you what we did.
        </Typography>

        {report.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {report.error}
          </Alert>
        )}

        <RadioGroup
          aria-label="Why are you reporting this review?"
          value={reason ?? ''}
          onChange={(e) => setReason(e.target.value as ReportReason)}
        >
          <Stack spacing={0.5}>
            {REPORT_REASONS.map((r) => (
              <FormControlLabel
                key={r.value}
                value={r.value}
                control={<Radio />}
                sx={{
                  m: 0,
                  px: 1,
                  py: 0.5,
                  borderRadius: 2,
                  border: 1,
                  borderColor: reason === r.value ? 'secondary.main' : 'divider',
                  alignItems: 'flex-start',
                  '& .MuiRadio-root': { mt: -0.25 },
                }}
                label={
                  <Stack sx={{ py: 0.75 }}>
                    <Typography fontWeight={600}>{r.label}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {r.hint}
                    </Typography>
                  </Stack>
                }
              />
            ))}
          </Stack>
        </RadioGroup>

        <TextField
          label={reason === 'other' ? 'What is wrong? (needed)' : 'Anything to add? (optional)'}
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
          multiline
          minRows={2}
          fullWidth
          sx={{ mt: 2 }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={close} disabled={report.busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!reason || needsDetails || report.busy}
          onClick={() => reason && report.send(row.id, reason, details)}
        >
          {report.busy ? 'Sending…' : 'Send report'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
