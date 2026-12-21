import { Box, Typography } from '@sinnapi/ui';

type Props = { date: string | null };

/**
 * A calendar leaf, month over day, pinned to the card's cover so the grid can
 * be scanned by date before anything is read. Always white on the photo (it
 * has to hold up on any image) with dark ink, in both colour schemes.
 *
 * `event_date` is a Postgres `date` (`YYYY-MM-DD`), parsed as local midnight
 * so the 19th never renders as the 18th west of UTC.
 */
export default function EventDateTile({ date }: Props) {
  const d = date ? new Date(`${date}T00:00:00`) : null;

  return (
    <Box
      aria-hidden
      sx={{
        width: 52,
        borderRadius: 2,
        overflow: 'hidden',
        textAlign: 'center',
        bgcolor: '#FFFFFF',
        color: '#1A1320',
        boxShadow: '0 4px 14px -4px rgba(16, 24, 40, .35)',
        lineHeight: 1,
        fontVariantNumeric: 'lining-nums tabular-nums',
      }}
    >
      <Typography
        component="span"
        sx={{
          display: 'block',
          py: 0.35,
          fontSize: '0.625rem',
          fontWeight: 700,
          letterSpacing: 1,
          textTransform: 'uppercase',
          color: '#FFFFFF',
          bgcolor: d ? '#946D0B' : '#8A8494',
        }}
      >
        {d ? d.toLocaleDateString(undefined, { month: 'short' }) : 'Date'}
      </Typography>
      <Typography
        component="span"
        sx={{ display: 'block', py: 0.5, fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.1 }}
      >
        {d ? d.getDate() : '—'}
      </Typography>
    </Box>
  );
}
