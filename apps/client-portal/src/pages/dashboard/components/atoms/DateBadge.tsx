import { Box, Typography } from '@sinnapi/ui';

type Props = { date: string };

/**
 * A small calendar leaf — month over day — so a list of bookings can be
 * scanned by date at a glance. Neutral, not gold: the date is information,
 * not an action.
 */
export default function DateBadge({ date }: Props) {
  const d = new Date(`${date}T00:00:00`);
  return (
    <Box
      aria-hidden
      sx={{
        width: 40,
        flexShrink: 0,
        py: 0.25,
        borderRadius: 1.5,
        border: 1,
        borderColor: 'divider',
        textAlign: 'center',
        lineHeight: 1,
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: 'block',
          fontSize: '0.625rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {d.toLocaleDateString(undefined, { month: 'short' })}
      </Typography>
      <Typography sx={{ fontSize: '1rem', fontWeight: 700, lineHeight: 1.2 }}>
        {d.getDate()}
      </Typography>
    </Box>
  );
}
