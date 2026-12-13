import {
  getEventTypes,
  getServiceCategoryOptions,
  listFeaturedVendors,
  listPublicEvents,
} from '@/lib/queries';
import { shuffleFeatured } from '@/containers/vendors/utils/shuffleFeatured';

/**
 * Upper bound on the featured spotlight. The rail scrolls horizontally, so this
 * is a payload guard rather than a layout constraint — it can grow with the
 * number of paying vendors without the section growing taller. The RPC clamps
 * anything larger.
 */
const FEATURED_LIMIT = 24;

/** The inspiration strip is a three-card teaser; /events carries the full feed. */
const EVENTS_LIMIT = 3;

/**
 * Server-side data loader for the home page. Keeps all data-fetching logic out
 * of the presentational container so the container stays a pure composition of
 * organisms.
 *
 * Both sections come from dedicated Supabase RPCs — `list_featured_vendors_public`
 * and `list_public_events` — which own their own projection, visibility rules and
 * ordering; the featured list only rotates within its tiers here. The calls are independent, so
 * they run concurrently and the page pays for one round trip, not two.
 *
 * Empty results are a legitimate state (the sections render their own empty /
 * hidden treatment), so there is no mock fallback: the home page always reflects
 * what is actually published.
 */
export async function getHomeData() {
  const [featured, events, categories, eventTypes] = await Promise.all([
    listFeaturedVendors(FEATURED_LIMIT),
    listPublicEvents(EVENTS_LIMIT),
    // A–Z by name (2026-12-13), like every other category list.
    getServiceCategoryOptions(),
    // Ribbon copy only; an outage just hides the ribbon.
    getEventTypes().catch(() => []),
  ]);

  return {
    // Same order as /vendors: paid partners first (highest plan first), each
    // tier and then the hand-picked vendors rotating per 15-minute window.
    featured: shuffleFeatured(featured),
    events,
    categories,
    categoryTotal: categories.length,
    occasionNames: eventTypes.map((t) => t.name),
  };
}
