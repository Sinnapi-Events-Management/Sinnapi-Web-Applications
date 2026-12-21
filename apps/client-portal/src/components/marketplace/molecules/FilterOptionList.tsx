import { useState } from 'react';
import { Box, Button, FormControlLabel, Radio, RadioGroup, Stack, Typography } from '@sinnapi/ui';
import type { ReactNode } from 'react';
import type { MarketplaceOption as FilterOption } from '../types';

type Props = {
  name: string;
  value: string;
  onChange: (next: string) => void;
  options: FilterOption[];
  /** Copy for the "no constraint" row. */
  anyLabel: string;
  /**
   * Matches per option under the *other* filters. Omit for bands the server
   * doesn't count (price, rating) and every option renders enabled.
   */
  counts?: Record<string, number>;
  /** Show this many, then a "Show all" toggle. Omit to list everything. */
  previewCount?: number;
  /** Optional decoration before an option's label (e.g. a star). */
  renderLabel?: (option: FilterOption) => ReactNode;
};

/**
 * A single-choice filter as a visible radio list — the sidebar pattern
 * Baymard found clients scan fastest, with the count beside each option.
 *
 * An option that would return nothing is disabled, except the selected one:
 * locking someone out of the control they'd need to undo their own choice is
 * worse than showing an empty set.
 */
export default function FilterOptionList({
  name,
  value,
  onChange,
  options,
  anyLabel,
  counts,
  previewCount,
  renderLabel,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const limit =
    previewCount && !expanded
      ? // Keep a selection made from below the fold visible when collapsed.
        Math.max(previewCount, selectedIndex + 1)
      : options.length;
  const visible = options.slice(0, limit);

  const row = (optionValue: string, label: ReactNode, count?: number) => {
    const disabled = counts !== undefined && optionValue !== '' && !count && optionValue !== value;
    return (
      <FormControlLabel
        key={optionValue || '__any'}
        value={optionValue}
        disabled={disabled}
        control={<Radio size="small" color="secondary" sx={{ p: 0.75 }} />}
        sx={{
          mx: 0,
          mr: 0,
          width: '100%',
          '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 },
        }}
        label={
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
              {label}
            </Typography>
            {count !== undefined && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                {count}
              </Typography>
            )}
          </Stack>
        }
      />
    );
  };

  return (
    <Box>
      <RadioGroup name={name} value={value} onChange={(_, next) => onChange(next)}>
        {row('', anyLabel)}
        {visible.map((option) =>
          row(
            option.value,
            renderLabel ? renderLabel(option) : option.label,
            counts ? (counts[option.value] ?? 0) : undefined,
          ),
        )}
      </RadioGroup>
      {previewCount !== undefined && options.length > previewCount && (
        <Button
          size="small"
          color="inherit"
          onClick={() => setExpanded((open) => !open)}
          sx={{ mt: 0.5, ml: -0.5, fontWeight: 600, color: 'text.secondary' }}
        >
          {expanded ? 'Show fewer' : `Show all ${options.length}`}
        </Button>
      )}
    </Box>
  );
}
