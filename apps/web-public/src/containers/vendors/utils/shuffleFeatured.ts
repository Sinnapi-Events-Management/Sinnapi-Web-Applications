/** Rotation window in ms — the featured order is stable within it, then reshuffles. */
const ROTATION_WINDOW_MS = 15 * 60 * 1000; // 15 min, matches the page's ISR revalidate.

/** Small, fast seeded PRNG (mulberry32) — deterministic given a seed. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded Fisher–Yates over a copy. */
function shuffleWith<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Orders the featured vendors for the rail so each one gets turns in the
 * leading spots, without breaking the paid ranking (product decision,
 * 2026-12-13):
 *
 *   1. Paid partners first, highest plan first (Elite, then Professional, …).
 *      The order is `partner_tier`, which the RPC already returns highest
 *      first.
 *   2. Within a tier, vendors rotate.
 *   3. The hand-picked vendors (no partner tier) come last and rotate too.
 *
 * The shuffle is seeded by the current 15-minute window, so every render in a
 * window gets the same order (ISR-safe, no hydration mismatch) and it reshuffles
 * when the window rolls over. Pure: the input array is not mutated.
 */
export function shuffleFeatured<T extends { partner_tier?: number | null }>(
  vendors: T[],
  now: number = Date.now(),
): T[] {
  const rand = mulberry32(Math.floor(now / ROTATION_WINDOW_MS));
  const groups = new Map<number, T[]>();
  for (const v of vendors) {
    const tier = v.partner_tier ?? Number.NEGATIVE_INFINITY;
    groups.set(tier, [...(groups.get(tier) ?? []), v]);
  }
  return [...groups.keys()]
    .sort((a, b) => b - a)
    .flatMap((tier) => shuffleWith(groups.get(tier) ?? [], rand));
}
