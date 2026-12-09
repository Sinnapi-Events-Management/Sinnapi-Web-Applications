import type { ElementType } from 'react';
import NextLink from 'next/link';
import { Box, Typography } from '@sinnapi/ui/atoms';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { categoryTileSx } from './categoryTileSx';

type CategoryLinkTileProps = {
  href: string;
  label: string;
  /** Category key: picks the hand-drawn or outlined category icon. */
  categoryKey?: string;
  /** Explicit icon for a non-category tile, e.g. "All". */
  icon?: ElementType;
  active: boolean;
};

/**
 * A category tile that is a real link: one URL per category, which works
 * before any JavaScript loads and can be indexed and shared. Same look as the
 * `/vendors` filter buttons (`categoryTileSx`). Server component.
 */
export default function CategoryLinkTile({
  href,
  label,
  categoryKey,
  icon: Icon,
  active,
}: CategoryLinkTileProps) {
  return (
    <Box
      component={NextLink}
      href={href}
      // `aria-current`, not colour alone: the selection is announced too.
      aria-current={active ? 'page' : undefined}
      data-active={active}
      sx={categoryTileSx(active)}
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
    </Box>
  );
}
