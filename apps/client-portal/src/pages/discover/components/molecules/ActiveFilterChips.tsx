import { Stack, Chip, Button } from '@sinnapi/ui';
import { FACET_KEYS, FACET_LABELS, type FacetKey, type FacetValues } from '../../schema/filters';
import type { FilterOption } from '../../schema/filters';

type ActiveFilterChipsProps = {
  query: string;
  values: FacetValues;
  savedOnly: boolean;
  /** Option lists per facet, used to turn a stored token back into its label. */
  options: Record<FacetKey, FilterOption[]>;
  onRemove: (key: FacetKey, value: string) => void;
  onClearSearch: () => void;
  onClearSaved: () => void;
  onClearAll: () => void;
};

/**
 * What is narrowing the grid right now, each removable on its own, plus
 * "Clear all" — Baymard's "applied filters overview". It matters most below
 * the sidebar breakpoint, where the controls hide in a drawer and a client can
 * otherwise forget why the grid looks so thin.
 */
export default function ActiveFilterChips({
  query,
  values,
  savedOnly,
  options,
  onRemove,
  onClearSearch,
  onClearSaved,
  onClearAll,
}: ActiveFilterChipsProps) {
  const active = FACET_KEYS.filter((key) => values[key]);
  const total = active.length + (query ? 1 : 0) + (savedOnly ? 1 : 0);
  if (total === 0) return null;

  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      flexWrap="wrap"
      alignItems="center"
      sx={{ mb: 2 }}
      aria-label="Applied filters"
    >
      {query && <Chip size="small" label={`“${query}”`} onDelete={onClearSearch} />}
      {savedOnly && <Chip size="small" label="Saved only" onDelete={onClearSaved} />}
      {active.map((key) => {
        const value = values[key];
        const label = options[key].find((option) => option.value === value)?.label ?? value;
        return (
          <Chip
            key={key}
            size="small"
            label={`${FACET_LABELS[key]}: ${label}`}
            onDelete={() => onRemove(key, '')}
          />
        );
      })}
      {total > 1 && (
        <Button size="small" color="inherit" onClick={onClearAll} sx={{ fontWeight: 600 }}>
          Clear all
        </Button>
      )}
    </Stack>
  );
}
