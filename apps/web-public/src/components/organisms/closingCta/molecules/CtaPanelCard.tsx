import NextLink from 'next/link';
import { Box, Button, Stack, Typography } from '@sinnapi/ui/atoms';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import { charcoalSurface, common, sectionSurface, withAlpha } from '@sinnapi/ui/tokens';
import { DARK, DARK_GOLD, GOLD_INK, TEAL, TEAL_INK } from '@/lib/heroStyle';
import { goldFillButton } from '@/lib/sx';
import type { CtaPanel } from '../types';

type CtaPanelCardProps = {
  panel: CtaPanel;
  /**
   * `pair`: one of two side-by-side cards, with its own h3.
   * `single`: the whole section in one wide card; it carries the section's
   * h2 (`heading`) and lays text and actions side by side on desktop.
   */
  layout: 'pair' | 'single';
  /** Filled action colour. Gold leads; teal marks the second audience. */
  tone?: 'gold' | 'teal';
  heading?: { id: string; title: string; subtitle?: string };
};

const cardSx = {
  position: 'relative',
  height: '100%',
  overflow: 'hidden',
  borderRadius: '20px',
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: sectionSurface.softBorder,
  boxShadow: `0 1px 2px ${withAlpha(TEAL_INK, 0.04)}, 0 18px 40px -22px ${withAlpha(TEAL_INK, 0.28)}`,
  [DARK]: {
    bgcolor: charcoalSurface.raised,
    borderColor: charcoalSurface.border,
    boxShadow: 'none',
  },
} as const;

const tealButtonSx = {
  bgcolor: TEAL,
  color: common.white,
  '&:hover': { bgcolor: TEAL_INK },
  [DARK]: {
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    '&:hover': { bgcolor: 'primary.dark' },
  },
} as const;

const outlinedButtonSx = {
  color: TEAL_INK,
  borderColor: withAlpha(TEAL_INK, 0.45),
  '&:hover': { borderColor: TEAL_INK, bgcolor: withAlpha(TEAL_INK, 0.05) },
  [DARK]: {
    color: 'text.primary',
    borderColor: withAlpha(common.white, 0.35),
    '&:hover': { borderColor: common.white, bgcolor: withAlpha(common.white, 0.06) },
  },
} as const;

/**
 * One audience's closing pitch. Not a link itself: it holds real buttons, so it
 * neither lifts on hover nor nests anchors. A gold or teal rule along the top
 * edge tells the two audiences apart at a glance. Server component, no JS.
 */
export default function CtaPanelCard({ panel, layout, tone = 'gold', heading }: CtaPanelCardProps) {
  const { Icon, audience, title, ticks, primary, secondary, footnote } = panel;
  const single = layout === 'single';

  const audienceRow = (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box
        aria-hidden
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          borderRadius: '12px',
          display: 'grid',
          placeItems: 'center',
          color: TEAL_INK,
          bgcolor: withAlpha(TEAL, 0.08),
          [DARK]: { color: DARK_GOLD, bgcolor: withAlpha(common.white, 0.06) },
        }}
      >
        <Icon sx={{ fontSize: 24 }} />
      </Box>
      <Typography
        component="p"
        sx={{
          fontSize: '0.95rem',
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: GOLD_INK,
          [DARK]: { color: DARK_GOLD },
        }}
      >
        {audience}
      </Typography>
    </Stack>
  );

  const tickList = (
    <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {ticks.map((tick) => (
        <Stack key={tick} component="li" direction="row" spacing={1} alignItems="center">
          <CheckCircleRounded
            aria-hidden
            sx={{ fontSize: 20, color: GOLD_INK, [DARK]: { color: DARK_GOLD } }}
          />
          <Typography component="span" sx={{ fontSize: '1.05rem', color: 'text.primary' }}>
            {tick}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );

  const actions = (
    <Box>
      <Stack
        direction={single ? { xs: 'column', sm: 'row', md: 'column' } : { xs: 'column', sm: 'row' }}
        spacing={1.5}
        // Full-width buttons on phones; in the single card they also fill the
        // narrow action column on desktop, where they stack.
        sx={{ '& > a': { width: { xs: '100%', sm: 'auto', md: single ? '100%' : 'auto' } } }}
      >
        <Button
          component={NextLink}
          href={primary.href}
          variant="contained"
          size="large"
          disableElevation
          sx={tone === 'gold' ? goldFillButton : tealButtonSx}
        >
          {primary.label}
        </Button>
        {secondary && (
          <Button
            component={NextLink}
            href={secondary.href}
            variant="outlined"
            size="large"
            sx={outlinedButtonSx}
          >
            {secondary.label}
          </Button>
        )}
      </Stack>
      {footnote && (
        <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
          {footnote}
        </Typography>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        ...cardSx,
        // Audience rule along the top edge.
        '&::before': {
          content: '""',
          position: 'absolute',
          insetInline: 0,
          top: 0,
          height: 4,
          bgcolor: tone === 'gold' ? 'secondary.main' : TEAL,
          [DARK]: { bgcolor: tone === 'gold' ? DARK_GOLD : 'primary.main' },
        },
        p: single ? { xs: 3, sm: 4, md: 5 } : { xs: 3, sm: 4 },
      }}
    >
      {single && heading ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,1fr) auto' },
            columnGap: 6,
            rowGap: 3,
            alignItems: 'center',
          }}
        >
          <Stack spacing={2}>
            {audienceRow}
            <Typography id={heading.id} component="h2" variant="h3">
              {heading.title}
            </Typography>
            {heading.subtitle && (
              <Typography sx={{ color: 'text.secondary', maxWidth: 620 }}>
                {heading.subtitle}
              </Typography>
            )}
            {tickList}
          </Stack>
          <Box sx={{ minWidth: { md: 260 } }}>{actions}</Box>
        </Box>
      ) : (
        <Stack spacing={2.5} sx={{ height: '100%' }}>
          {audienceRow}
          {title && (
            <Typography component="h3" variant="h4">
              {title}
            </Typography>
          )}
          {tickList}
          {/* Pushes the actions to the card's foot so both cards align. */}
          <Box sx={{ flexGrow: 1 }} />
          {actions}
        </Stack>
      )}
    </Box>
  );
}
