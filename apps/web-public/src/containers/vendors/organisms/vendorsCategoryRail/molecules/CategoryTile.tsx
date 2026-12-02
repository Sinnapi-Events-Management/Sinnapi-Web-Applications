'use client';
import type { ElementType } from 'react';
import { Box, ButtonBase, Typography } from '@sinnapi/ui/atoms';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { categoryTileSx } from '@/components/molecules/categoryTile/categoryTileSx';

type CategoryTileProps = {
  label: string;
  /** Category key → hand-drawn/outlined category icon. */
  categoryKey?: string;
  /** Explicit icon for non-category tiles (e.g. "All"). */
  icon?: ElementType;
  active: boolean;
  /** Result count; omitted while counts are unavailable. */
  count?: number;
  /** Zero-result tiles are dimmed and inert — unless selected, so the visitor can always leave. */
  disabled?: boolean;
  onClick: () => void;
};

/**
 * Filter tile for the `/vendors` rail: one rounded icon-over-label button, in
 * the same language as the home category band. The whole tile is the tap
 * target (≥ 88×104px). Look shared with the landing-page link tiles via
 * `categoryTileSx`.
 */
export default function CategoryTile({
  label,
  categoryKey,
  icon: Icon,
  active,
  count,
  disabled,
  onClick,
}: CategoryTileProps) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      data-active={active}
      // The visible label is clipped to two lines; the name stays complete here.
      aria-label={count != null ? `${label}, ${count} vendors` : label}
      sx={categoryTileSx(active, disabled)}
    >
      <Box className="tile-icon">
        {categoryKey ? (
          <CategoryIcon categoryKey={categoryKey} size={40} />
        ) : Icon ? (
          <Icon sx={{ fontSize: 32 }} />
        ) : null}
      </Box>
      <Typography component="span" className="tile-label">
        {label}
      </Typography>
      {count != null && (
        <Typography
          component="span"
          sx={{ opacity: active ? 0.8 : 0.55, lineHeight: 1, fontSize: 11 }}
        >
          {count}
        </Typography>
      )}
    </ButtonBase>
  );
}
