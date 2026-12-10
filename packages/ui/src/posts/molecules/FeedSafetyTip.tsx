'use client';
import { Box, Paper, Typography } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

/**
 * The standing anti-scam reminder beside the feed. Scams on event
 * marketplaces almost always move the payment off the platform, so the tip
 * says exactly that and points at the Report button.
 */
export function FeedSafetyTip({ portal }: { portal: 'client' | 'vendor' | 'admin' }) {
  const body =
    portal === 'vendor'
      ? 'Sinnapi never asks for your password or a fee by message. If a post asks you to pay to be featured or to share your account, report it.'
      : 'Pay vendors only through Sinnapi. If anyone asks you to send money to a personal number, report the post. We review every report.';
  return (
    <Paper
      variant="outlined"
      component="aside"
      aria-labelledby="feed-safety-title"
      sx={{ borderRadius: 3.5, p: 2.25, display: 'flex', gap: 1.5 }}
    >
      <ShieldOutlinedIcon sx={{ color: 'success.main', mt: 0.25 }} aria-hidden />
      <Box>
        <Typography id="feed-safety-title" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>
          Stay safe
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {body}
        </Typography>
      </Box>
    </Paper>
  );
}
