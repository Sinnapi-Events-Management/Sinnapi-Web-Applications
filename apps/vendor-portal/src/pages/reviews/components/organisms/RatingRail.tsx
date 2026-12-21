import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  Collapse,
  Divider,
  Rating,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@sinnapi/ui';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import type { RatingBand, ReviewStats, StarFilter } from '../../schema';
import RatingBandRow from '../molecules/RatingBandRow';

type Props = {
  average: number;
  publishedCount: number;
  bands: RatingBand[];
  stats: ReviewStats;
  star: StarFilter;
  onSelectStar: (star: StarFilter) => void;
};

/**
 * The vendor's standing and the way into the reviews behind it (user's
 * choice, 2026-12-20: a sticky rail beside the list from `lg`).
 *
 * From `lg` it is a column: the score as clients see it, the five bars (each
 * one a filter), then three figures: owed replies, reply rate, new in 30 days.
 *
 * Below `lg` the same card sits above the list, laid out across: the score
 * beside the three figures, and the bars behind "Score breakdown" so the first
 * review is not pushed off a phone screen. The bars open by themselves when a
 * score filter is already set (from the URL), so a filter is never hidden.
 */
export default function RatingRail({
  average,
  publishedCount,
  bands,
  stats,
  star,
  onSelectStar,
}: Props) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('lg'));
  const [open, setOpen] = useState(star !== 0);
  const showBars = wide || open || star !== 0;
  const hasScore = publishedCount > 0;

  const figures: { key: string; label: string; value: ReactNode; dot?: string }[] = [
    {
      key: 'to-reply',
      label: 'To reply',
      value: stats.toReply,
      dot: stats.toReply > 0 ? 'warning.main' : 'success.main',
    },
    {
      key: 'rate',
      label: 'Reply rate',
      value: stats.replyRate == null ? '—' : `${Math.round(stats.replyRate * 100)}%`,
    },
    { key: 'recent', label: 'New in 30 days', value: stats.recent },
  ];

  return (
    <Card
      component="aside"
      variant="outlined"
      aria-label="Your rating"
      sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}
    >
      <Box
        sx={{
          display: 'grid',
          gap: { xs: 2, lg: 2.5 },
          gridTemplateColumns: { xs: '1fr', sm: 'auto minmax(0, 1fr)', lg: '1fr' },
          alignItems: 'center',
        }}
      >
        {/* Score */}
        <Stack
          direction={{ xs: 'row', lg: 'column' }}
          spacing={{ xs: 1.5, lg: 0.5 }}
          alignItems={{ xs: 'center', lg: 'flex-start' }}
        >
          <Typography
            component="p"
            sx={{
              fontSize: { xs: '2.5rem', lg: '3.25rem' },
              lineHeight: 1,
              fontWeight: 700,
              fontVariantNumeric: 'lining-nums tabular-nums',
            }}
          >
            {hasScore ? average.toFixed(1) : '—'}
          </Typography>
          <Box>
            <Rating
              value={average}
              precision={0.1}
              readOnly
              size="small"
              aria-label={`Average ${average.toFixed(1)} out of 5`}
            />
            <Typography variant="body2" color="text.secondary">
              {hasScore
                ? `${publishedCount.toLocaleString()} published ${publishedCount === 1 ? 'review' : 'reviews'}`
                : 'No published reviews yet'}
            </Typography>
          </Box>
        </Stack>

        {/* Figures */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', lg: '1fr' },
            borderTop: { xs: 1, sm: 0, lg: 1 },
            borderLeft: { xs: 0, sm: 1, lg: 0 },
            borderColor: { xs: 'divider', sm: 'divider', lg: 'divider' },
            pt: { xs: 2, sm: 0, lg: 2 },
            pl: { xs: 0, sm: 2.5, lg: 0 },
            rowGap: 1.25,
          }}
        >
          {figures.map((f) => (
            <Stack
              key={f.key}
              direction={{ xs: 'column', lg: 'row' }}
              justifyContent={{ lg: 'space-between' }}
              alignItems={{ xs: 'flex-start', lg: 'center' }}
              sx={{ minWidth: 0 }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
                {f.dot && (
                  <Box
                    sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: f.dot, flexShrink: 0 }}
                  />
                )}
                <Typography variant="body2" color="text.secondary" fontWeight={600} noWrap>
                  {f.label}
                </Typography>
              </Stack>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: '1.25rem', lg: '1rem' },
                  fontVariantNumeric: 'lining-nums tabular-nums',
                }}
              >
                {f.value}
              </Typography>
            </Stack>
          ))}
        </Box>
      </Box>

      {/* Bars */}
      {!wide && (
        <Button
          size="small"
          color="inherit"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={showBars}
          endIcon={
            <ExpandMoreRounded
              sx={{ transform: showBars ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}
            />
          }
          sx={{ mt: 1.5, ml: -0.75, color: 'text.secondary', fontWeight: 600 }}
        >
          Score breakdown
        </Button>
      )}
      <Collapse in={showBars} unmountOnExit>
        {wide && <Divider sx={{ my: 2 }} />}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
          Tap a score to see those reviews
        </Typography>
        <Stack spacing={0.25} sx={{ mx: -1 }}>
          {bands.map((band) => (
            <RatingBandRow
              key={band.star}
              band={band}
              selected={star === band.star}
              dimmed={star !== 0}
              onSelect={() => onSelectStar(band.star as StarFilter)}
            />
          ))}
        </Stack>
      </Collapse>
    </Card>
  );
}
