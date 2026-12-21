import { Box } from '@sinnapi/ui';
import ScheduleRounded from '@mui/icons-material/ScheduleRounded';
import type { Countdown } from '../../schema';

type Props = { countdown: Countdown };

/**
 * "In 5 days", "Today", "2 weeks ago". Today/tomorrow and this week are the
 * loud ones (gold ink, the colour of something to act on); everything else is
 * quiet text so a grid of countdowns does not shout all at once.
 */
export default function EventCountdown({ countdown }: Props) {
  const loud = countdown.tone === 'now' || countdown.tone === 'soon';
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        fontSize: '0.8125rem',
        fontWeight: loud ? 700 : 500,
        color: loud ? 'secondary.dark' : 'text.secondary',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'lining-nums tabular-nums',
        '[data-mui-color-scheme="dark"] &': loud ? { color: 'secondary.main' } : {},
      }}
    >
      <ScheduleRounded sx={{ fontSize: 16 }} />
      {countdown.label}
    </Box>
  );
}
