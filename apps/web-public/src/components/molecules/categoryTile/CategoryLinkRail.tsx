import NextLink from 'next/link';
import { Box, Typography } from '@sinnapi/ui/atoms';
import CategoryIcon from '@/components/atoms/categoryIcon';
import type { CategoryOption } from '@/lib/types';
import { categoryTileSx, tileRailSx } from './categoryTileSx';

type CategoryLinkRailProps = {
  categories: CategoryOption[];
  /** Key of the page being viewed — rendered selected and moved to the front. */
  activeKey?: string;
};

/**
 * Swipeable rail of category tiles that *navigate* to each category's landing
 * page (the `/vendors` rail filters in place instead). Server-rendered, no
 * client JS; the current category leads so it's visible without scrolling.
 */
export default function CategoryLinkRail({ categories, activeKey }: CategoryLinkRailProps) {
  const ordered = activeKey
    ? [
        ...categories.filter((c) => c.key === activeKey),
        ...categories.filter((c) => c.key !== activeKey),
      ]
    : categories;

  return (
    <Box
      component="nav"
      aria-label="Other vendor categories"
      sx={[
        tileRailSx,
        {
          px: { xs: 2, sm: 0 },
          maskImage: 'linear-gradient(to right, #000 calc(100% - 40px), transparent)',
          WebkitMaskImage: 'linear-gradient(to right, #000 calc(100% - 40px), transparent)',
        },
      ]}
    >
      {ordered.map((c) => {
        const active = c.key === activeKey;
        return (
          <Box
            key={c.key}
            component={NextLink}
            href={`/vendors/category/${encodeURIComponent(c.key)}`}
            aria-current={active ? 'page' : undefined}
            sx={categoryTileSx(active)}
          >
            <Box className="tile-icon">
              <CategoryIcon categoryKey={c.key} size={40} />
            </Box>
            <Typography component="span" className="tile-label">
              {c.name}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
