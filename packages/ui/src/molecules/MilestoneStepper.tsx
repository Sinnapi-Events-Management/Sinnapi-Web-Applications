'use client';
import { Box, Stack, Typography } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import type { MilestoneState, MilestoneStep } from './quotationMilestones';

export type MilestoneStepperProps = {
  steps: MilestoneStep[];
  /** Accessible name for the list. */
  ariaLabel?: string;
};

const DOT = 24;

function dotSx(state: MilestoneState) {
  return (t: Theme) => {
    const gold = t.palette.secondary.main;
    const base = {
      width: DOT,
      height: DOT,
      borderRadius: '50%',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      boxSizing: 'border-box' as const,
      '& svg': { fontSize: 15 },
    };
    switch (state) {
      case 'done':
        return { ...base, bgcolor: gold, color: t.palette.secondary.contrastText };
      case 'current':
        return {
          ...base,
          border: `2px solid ${gold}`,
          bgcolor: alpha(gold, 0.12),
          boxShadow: `0 0 0 4px ${alpha(gold, 0.14)}`,
          '&::after': {
            content: '""',
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: gold,
          },
        };
      case 'stopped':
        return {
          ...base,
          border: `2px solid ${t.palette.error.main}`,
          color: t.palette.error.main,
          bgcolor: alpha(t.palette.error.main, 0.08),
        };
      case 'skipped':
        // Not applicable (paid directly): a dashed ring with a dash, so it
        // reads as "not tracked here", neither done nor waiting.
        return {
          ...base,
          border: `2px dashed ${t.palette.text.disabled}`,
          color: t.palette.text.secondary,
        };
      default:
        return { ...base, border: `2px solid ${t.palette.divider}` };
    }
  };
}

/**
 * A row of milestones with the one in play marked, used under both portals'
 * quotation heroes (fed by `quotationMilestones`). Shared, not forked: the
 * client and the vendor are looking at the same quote.
 *
 * It shows the steps done, the one in play with a note under it ("Your turn",
 * "Waiting for client"), and where something that ended stopped.
 *
 * Responsive: from `sm` every step carries its label. On a phone six labels do
 * not fit across 360px, so the dots stay and one line below names the step in
 * play, "Step 5 of 6 · Paid · Payment due". Nothing is lost, only condensed.
 *
 * Accessible as an ordered list with `aria-current="step"`. State is never shown
 * by colour alone: done carries a tick, stopped a cross, skipped a dash on a
 * dashed ring, current a ring.
 */
export function MilestoneStepper({ steps, ariaLabel = 'Progress' }: MilestoneStepperProps) {
  if (steps.length === 0) return null;
  const at = steps.findIndex((s) => s.state === 'current' || s.state === 'stopped');
  const focus = at === -1 ? null : steps[at];
  const finished = at === -1 && steps.every((s) => s.state === 'done' || s.state === 'skipped');

  return (
    <Box>
      <Box
        component="ol"
        aria-label={ariaLabel}
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
        }}
      >
        {steps.map((step, i) => {
          const isFocus = step.state === 'current' || step.state === 'stopped';
          return (
            <Box
              component="li"
              key={step.key}
              aria-current={isFocus ? 'step' : undefined}
              sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                minWidth: 0,
                // Connector to the previous step, drawn behind the dots.
                ...(i > 0 && {
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: DOT / 2 - 1,
                    right: `calc(50% + ${DOT / 2 + 4}px)`,
                    left: `calc(-50% + ${DOT / 2 + 4}px)`,
                    height: 2,
                    borderRadius: 1,
                    bgcolor: (t: Theme) =>
                      step.state === 'done' || isFocus
                        ? t.palette.secondary.main
                        : t.palette.divider,
                  },
                }),
              }}
            >
              <Box sx={dotSx(step.state)}>
                {step.state === 'done' && <CheckRoundedIcon />}
                {step.state === 'stopped' && <CloseRoundedIcon />}
                {step.state === 'skipped' && <RemoveRoundedIcon />}
              </Box>
              <Typography
                variant="caption"
                sx={{
                  display: { xs: 'none', sm: 'block' },
                  mt: 1,
                  fontWeight: isFocus ? 700 : 500,
                  color:
                    step.state === 'upcoming'
                      ? 'text.disabled'
                      : step.state === 'stopped'
                        ? 'error.main'
                        : 'text.primary',
                  lineHeight: 1.3,
                }}
                noWrap
              >
                {step.label}
              </Typography>
              {step.caption && (
                <Typography
                  variant="caption"
                  color={
                    step.state === 'stopped'
                      ? 'error.main'
                      : step.captionTone === 'warning'
                        ? 'warning.main'
                        : 'text.secondary'
                  }
                  sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.3, maxWidth: '100%' }}
                  noWrap
                >
                  {step.caption}
                </Typography>
              )}
              {/* The label is read out on every screen size, even where it is
                  hidden visually. */}
              <Box
                component="span"
                sx={{
                  display: { xs: 'block', sm: 'none' },
                  position: 'absolute',
                  width: 1,
                  height: 1,
                  overflow: 'hidden',
                  clip: 'rect(0 0 0 0)',
                }}
              >
                {step.label}
                {step.caption ? `, ${step.caption}` : ''}
                {step.state === 'done' ? ', done' : ''}
              </Box>
            </Box>
          );
        })}
      </Box>

      {/* Phone summary line in place of the hidden labels. */}
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="baseline"
        aria-hidden
        sx={{ display: { xs: 'flex', sm: 'none' }, mt: 1.25, minWidth: 0 }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
          {finished ? 'All done' : `Step ${at + 1} of ${steps.length}`}
        </Typography>
        {focus && (
          <Typography
            variant="caption"
            fontWeight={700}
            color={focus.state === 'stopped' ? 'error.main' : 'text.primary'}
            noWrap
          >
            · {focus.label}
            {focus.caption ? ` · ${focus.caption}` : ''}
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
