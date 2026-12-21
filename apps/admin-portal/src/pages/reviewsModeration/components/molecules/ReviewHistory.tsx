import { Box, Stack, Typography } from '@mui/material';
import { fullTime } from '@sinnapi/ui/posts';
import { ACTION_LABEL, type ReviewHistoryEntry } from '../../schema';

/** Every decision on this review, newest first, from `audit_logs`. */
export default function ReviewHistory({ entries }: { entries: ReviewHistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No decisions yet.
      </Typography>
    );
  }
  return (
    <Stack component="ol" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {entries.map((e, i) => (
        <Box component="li" key={`${e.at}-${i}`} sx={{ display: 'flex', gap: 1.25 }}>
          <Box
            sx={{
              mt: 0.9,
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: 'text.disabled',
              flexShrink: 0,
            }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2">
              <strong>{e.actor ?? 'An admin'}</strong>{' '}
              {(ACTION_LABEL[e.action] ?? e.action).toLowerCase()}
              <Typography component="span" variant="caption" color="text.secondary">
                {' '}
                · {fullTime(e.at)}
              </Typography>
            </Typography>
            {e.after?.note && (
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                “{e.after.note}”
              </Typography>
            )}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
