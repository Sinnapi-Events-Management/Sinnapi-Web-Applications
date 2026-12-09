'use client';
import type { ReactNode } from 'react';
import { Box, Stack, Typography, Button, Skeleton } from '@sinnapi/ui/atoms';
import { Close } from '@mui/icons-material';

type ToolbarSummaryProps = {
  loaded: number;
  total: number;
  activeFilters: number;
  isLoading: boolean;
  onClear: () => void;
  /** Trailing control on the same row, e.g. the phone "Filters" button. */
  action?: ReactNode;
};

/**
 * The toolbar's count row: what the visitor is looking at, the way out of it,
 * and (on phones) the button that opens the filters.
 *
 * The two readings are deliberately different. Unfiltered, there's nothing to
 * compare against, so it states the size of the marketplace. Filtered, it
 * reports how much of the matching set is on screen — which is the honest
 * reading for an infinitely-scrolling grid, where "24 of 112" tells you both
 * that your filter matched a lot and that you haven't seen it all yet.
 *
 * Renders a skeleton rather than "0 vendors" on first load: a real zero is
 * meaningful ("nothing matches") and must not be confused with "not counted yet".
 */
export default function ToolbarSummary({
  loaded,
  total,
  activeFilters,
  isLoading,
  onClear,
  action,
}: ToolbarSummaryProps) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
        <Typography variant="body1" color="text.secondary" aria-live="polite">
          {isLoading ? (
            <Skeleton variant="text" width={110} />
          ) : activeFilters > 0 ? (
            <>
              Showing{' '}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
                {loaded}
              </Box>{' '}
              of {total} {total === 1 ? 'match' : 'matches'}
            </>
          ) : (
            <>
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
                {total}
              </Box>{' '}
              {total === 1 ? 'vendor' : 'vendors'}
            </>
          )}
        </Typography>

        {activeFilters > 0 && (
          <Button
            size="small"
            startIcon={<Close sx={{ fontSize: 16 }} />}
            onClick={onClear}
            sx={{ fontWeight: 600, flexShrink: 0 }}
          >
            Clear all
          </Button>
        )}
      </Stack>

      {action}
    </Stack>
  );
}
