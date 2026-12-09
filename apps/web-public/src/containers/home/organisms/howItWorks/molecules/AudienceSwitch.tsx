import { Box } from '@sinnapi/ui/atoms';
import type { Audience } from '../data/audiences';
import { HAS_SUPPORT, ROOT, radioId, visuallyHidden } from '../utils/selectors';

/**
 * "Planning an event | I'm a vendor" segmented switch.
 *
 * It's a native radio group, not React state: the section stays a server
 * component (no hydration, works before JS), arrow keys move between options
 * for free, and screen readers announce "radio, 1 of 2". The sibling panels
 * listen through `:has()` (see StepPath). Browsers without `:has()` hide the
 * switch and show both paths stacked, so nobody is stuck on one audience.
 */
export default function AudienceSwitch({ audiences }: { audiences: Audience[] }) {
  const [first] = audiences;
  const last = audiences[audiences.length - 1];

  return (
    <Box
      component="fieldset"
      sx={{
        border: 0,
        p: 0,
        m: 0,
        mb: { xs: 4, md: 6 },
        minWidth: 0,
        display: 'none',
        justifyContent: 'center',
        [HAS_SUPPORT]: { display: 'flex' },
      }}
    >
      <Box component="legend" sx={visuallyHidden}>
        Show the steps for
      </Box>
      <Box
        sx={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: `repeat(${audiences.length}, minmax(0, 1fr))`,
          width: { xs: '100%', sm: 440 },
          p: 0.5,
          borderRadius: 999,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          // The section is `background.paper` in dark mode — drop the track to
          // the canvas so the switch still reads as an inset control.
          '[data-mui-color-scheme="dark"] &': { bgcolor: 'background.default' },
        }}
      >
        {/* Sliding thumb under the selected option. */}
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: 4,
            width: `calc(${100 / audiences.length}% - 4px)`,
            borderRadius: 999,
            bgcolor: 'primary.main',
            boxShadow: 2,
            transition: 'transform 380ms var(--reveal-ease)',
            [`${ROOT}:has(#${radioId(last.id)}:checked) &`]: { transform: 'translateX(100%)' },
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
        {audiences.map((a) => (
          <Box
            key={a.id}
            component="label"
            sx={{
              position: 'relative',
              zIndex: 1,
              display: 'block',
              py: 1.25,
              px: 2,
              borderRadius: 999,
              textAlign: 'center',
              cursor: 'pointer',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              fontSize: { xs: '1.0625rem', md: '1.125rem' },
              fontWeight: 600,
              lineHeight: 1.3,
              color: 'text.secondary',
              transition: 'color 250ms ease',
              '&:hover': { color: 'text.primary' },
              '&:has(input:checked)': { color: 'primary.contrastText' },
              '&:has(input:focus-visible)': {
                outline: '2px solid',
                outlineColor: 'secondary.main',
                outlineOffset: 2,
              },
            }}
          >
            <Box
              component="input"
              type="radio"
              name="home-how-audience"
              id={radioId(a.id)}
              value={a.id}
              defaultChecked={a.id === first.id}
              sx={visuallyHidden}
            />
            {a.label}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
