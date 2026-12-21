import { Button, Chip, Stack } from '@sinnapi/ui';
import type { MarketplaceOption } from '@/components/marketplace/types';

type Props = {
  query: string;
  categoryKey: string;
  regionKey: string;
  categoryOptions: MarketplaceOption[];
  regionOptions: MarketplaceOption[];
  onClearSearch: () => void;
  onClearCategory: () => void;
  onClearRegion: () => void;
  onClearAll: () => void;
};

const labelOf = (options: MarketplaceOption[], key: string) =>
  options.find((option) => option.value === key)?.label ?? key;

/** What is narrowing the offers right now, each removable, plus "Clear all". */
export default function OfferActiveChips({
  query,
  categoryKey,
  regionKey,
  categoryOptions,
  regionOptions,
  onClearSearch,
  onClearCategory,
  onClearRegion,
  onClearAll,
}: Props) {
  const count = (query ? 1 : 0) + (categoryKey ? 1 : 0) + (regionKey ? 1 : 0);
  if (count === 0) return null;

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
      {categoryKey && (
        <Chip
          size="small"
          label={`Category: ${labelOf(categoryOptions, categoryKey)}`}
          onDelete={onClearCategory}
        />
      )}
      {regionKey && (
        <Chip
          size="small"
          label={`Location: ${labelOf(regionOptions, regionKey)}`}
          onDelete={onClearRegion}
        />
      )}
      {count > 1 && (
        <Button size="small" color="inherit" onClick={onClearAll} sx={{ fontWeight: 600 }}>
          Clear all
        </Button>
      )}
    </Stack>
  );
}
