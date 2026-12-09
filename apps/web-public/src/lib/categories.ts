import { hasCategoryArt } from '@/components/atoms/categoryIcon';
import { getServiceCategoryOptions, getVendorFacetCounts } from '@/lib/queries';
import type { CategoryOption } from '@/lib/types';

/**
 * Orders categories for browsing surfaces: most vendors first (what visitors
 * can actually book), then categories with hand-drawn art, then the admin's
 * `sort_order` (the order `getServiceCategoryOptions` already returns).
 */
export function rankCategories(
  categories: CategoryOption[],
  counts: Record<string, number>,
): CategoryOption[] {
  return categories
    .map((c, order) => ({ c, order, n: counts[c.key] ?? 0, art: hasCategoryArt(c.key) ? 1 : 0 }))
    .sort((a, b) => b.n - a.n || b.art - a.art || a.order - b.order)
    .map(({ c }) => c);
}

/**
 * Active categories ranked by live vendor count. Counts only order the list,
 * so a counts outage degrades to admin order instead of failing the page.
 */
export async function getRankedCategories(): Promise<CategoryOption[]> {
  const [categories, counts] = await Promise.all([
    getServiceCategoryOptions(),
    getVendorFacetCounts().catch(() => ({ category: {} as Record<string, number> })),
  ]);
  return rankCategories(categories, counts.category);
}
