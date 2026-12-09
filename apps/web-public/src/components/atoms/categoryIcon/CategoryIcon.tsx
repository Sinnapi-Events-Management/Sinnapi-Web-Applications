import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Box } from '@sinnapi/ui/atoms';
import { CATEGORY_ART } from './CategoryArt';
import { CATEGORY_FALLBACK_ICONS, GENERIC_CATEGORY_ICON, normaliseCategoryKey } from './fallbacks';

type CategoryIconProps = {
  /** `service_categories.key` — the only lookup; display names can be renamed. */
  categoryKey: string;
  /** Rendered width/height in px. */
  size?: number;
  /** Stroke width in viewBox units; 2 is the house weight. Thinner reads finer at large sizes. */
  strokeWidth?: number;
};

const ART = new Map(
  Object.entries(CATEGORY_ART).map(([key, art]) => [normaliseCategoryKey(key), art]),
);

/**
 * Tags each stroke so it can "draw itself in" when the surrounding
 * `[data-reveal]` element enters the viewport (CSS in globals.css). Strokes
 * with their own dash pattern and filled accent dots are left alone.
 */
function withDrawTags(art: ReactNode): ReactNode {
  const root = art as ReactElement<{ children?: ReactNode }>;
  return Children.map(root.props.children, (child) => {
    if (!isValidElement<Record<string, unknown>>(child)) return child;
    if (child.props.strokeDasharray || child.props.stroke === 'none') return child;
    return cloneElement(child, { pathLength: 1, className: 'cat-stroke' });
  });
}

export function hasCategoryArt(categoryKey: string): boolean {
  return ART.has(normaliseCategoryKey(categoryKey));
}

/**
 * One icon per service category, keyed by category key. Hand-drawn line art
 * when it exists (`./CategoryArt`), otherwise the matching outlined library icon
 * (`./fallbacks`), otherwise a generic mark — a new admin-created category
 * never breaks a tile, it just looks generic until someone draws it.
 *
 * Colour comes from `currentColor`, so the parent decides (gold on the teal
 * band, teal on paper, etc). Server-safe: no hooks, no client JS.
 */
export default function CategoryIcon({
  categoryKey,
  size = 48,
  strokeWidth = 2,
}: CategoryIconProps) {
  const art = ART.get(normaliseCategoryKey(categoryKey));

  if (art) {
    return (
      <Box
        component="svg"
        viewBox="0 0 64 64"
        aria-hidden
        focusable="false"
        className="cat-art"
        sx={{
          width: size,
          height: size,
          flexShrink: 0,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }}
      >
        {withDrawTags(art)}
      </Box>
    );
  }

  const Fallback =
    CATEGORY_FALLBACK_ICONS[normaliseCategoryKey(categoryKey)] ?? GENERIC_CATEGORY_ICON;
  // Library glyphs fill ~83% of their 24-unit box; scale up a touch to match the art's weight.
  return <Fallback aria-hidden sx={{ fontSize: Math.round(size * 0.86), flexShrink: 0 }} />;
}
