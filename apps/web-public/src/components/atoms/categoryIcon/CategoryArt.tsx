import type { ReactNode } from 'react';

/**
 * Hand-drawn Sinnapi category line art.
 *
 * One family: 64×64 viewBox, 2px round-capped stroke in `currentColor`, no
 * fills except tiny accent dots (`fill="currentColor"`). Keep new drawings to
 * that grammar so the set reads as one hand — see CategoryIcon for the frame.
 *
 * Keyed by `service_categories.key` (stable), never by display name (which an
 * admin can rename). The 24 drawn here are the production categories with the
 * most vendors (2026-12-02) plus the ones clients search for most
 * (photographer, venue, dj, pa, videographer). Everything else falls back to
 * the outlined library icons in `./fallbacks`.
 */
const dot = (cx: number, cy: number, r = 1.6) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
);

export const CATEGORY_ART: Record<string, ReactNode> = {
  // Decor — floral arch over a stage
  decorator: (
    <>
      <path d="M10 58V32a22 22 0 0 1 44 0v26" />
      <path d="M17 58V33a15 15 0 0 1 30 0v25" />
      <path d="M17 34c5 6 10 8 15 8s10-2 15-8" />
      <path d="M24 39v19M40 39v19" />
      <path d="M4 58h56" />
      <circle cx="13.5" cy="22" r="3.5" />
      {dot(13.5, 22, 1.2)}
      <circle cx="21" cy="13" r="3.5" />
      {dot(21, 13, 1.2)}
      <circle cx="32" cy="9" r="3.5" />
      {dot(32, 9, 1.2)}
      <circle cx="43" cy="13" r="3.5" />
      {dot(43, 13, 1.2)}
      <circle cx="50.5" cy="22" r="3.5" />
      {dot(50.5, 22, 1.2)}
      <path d="M8 32c-2 2-2 5 0 7M56 32c2 2 2 5 0 7" />
    </>
  ),

  // Wedding planner — checklist clipboard and pencil
  wedding_planner: (
    <>
      <rect x="10" y="12" width="32" height="46" rx="3" />
      <rect x="18" y="7" width="16" height="9" rx="2" />
      <path d="M16 26l2.5 2.5L23 24M27 26h9" />
      <path d="M16 36l2.5 2.5L23 34M27 36h9" />
      <path d="M16 46l2.5 2.5L23 44M27 46h6" />
      <path d="M46 44l10-10 3 3-10 10-4.5 1.5z" />
      <path d="M53 37l3 3" />
    </>
  ),

  // Event rentals — chiavari chair and a dressed table with a candle
  event_rentals: (
    <>
      <path d="M8 14v42M22 14v18" />
      <path d="M8 14h14M8 20h14M8 26h14" />
      <path d="M8 32h17v5H8" />
      <path d="M11 37v19M23 37v19" />
      <path d="M30 32h28" />
      <path d="M31 32c0 6 1 10 3 12M57 32c0 6-1 10-3 12" />
      <path d="M44 32v24M37 56h14" />
      <path d="M44 24v8" />
      <path d="M44 16c-1.6 2-1.6 4.4 0 6 1.6-1.6 1.6-4 0-6z" />
    </>
  ),

  // Gift packaging — wrapped box with a bow
  gift_packaging: (
    <>
      <rect x="12" y="30" width="40" height="26" rx="2" />
      <rect x="9" y="22" width="46" height="8" rx="2" />
      <path d="M32 22v34" />
      <path d="M32 22c-5-9-15-9-13-3 1.5 4 9 3 13 3z" />
      <path d="M32 22c5-9 15-9 13-3-1.5 4-9 3-13 3z" />
      <path d="M55 7v6M52 10h6" />
      <path d="M7 10v4M5 12h4" />
    </>
  ),

  // Gowns — wedding gown on a hook
  gowns: (
    <>
      <path d="M29.5 8.5a2.5 2.5 0 1 1 2.5 2.5v3" />
      <path d="M32 14l-14 7h28z" />
      <path d="M25 21h14l2 10H23z" />
      <path d="M27 21l5 4 5-4" />
      <path d="M23 31c-3 9-9 18-12 26h42c-3-8-9-17-12-26" />
      <path d="M28 35l-5 22M36 35l5 22M32 34v23" />
    </>
  ),

  // Florist — wrapped bouquet
  florist: (
    <>
      <circle cx="22" cy="20" r="6" />
      {dot(22, 20)}
      <circle cx="42" cy="20" r="6" />
      {dot(42, 20)}
      <circle cx="32" cy="12" r="6" />
      {dot(32, 12)}
      <circle cx="32" cy="27" r="5" />
      {dot(32, 27)}
      <path d="M14 31c4-3 8-2 10 1M50 31c-4-3-8-2-10 1" />
      <path d="M21 36h22L32 58z" />
      <path d="M27 44h10" />
      <path d="M26 36l2-4M38 36l-2-4" />
    </>
  ),

  // Juice & beverages — glass with straw, lemon and ice
  juice_beverages: (
    <>
      <path d="M16 18h26l-3.5 38h-19z" />
      <path d="M17.5 30h23" />
      <path d="M33 18l6-12h7" />
      <circle cx="44" cy="20" r="7" />
      <path d="M44 13v14M37 20h14" />
      <rect x="23" y="35" width="7" height="7" rx="1.5" transform="rotate(-12 26.5 38.5)" />
      <circle cx="33" cy="47" r="1.8" />
      <circle cx="27" cy="50" r="1.4" />
    </>
  ),

  // Catering — cloche on a platter with steam
  caterer: (
    <>
      <path d="M6 48h52M14 53h36" />
      <path d="M11 48a21 21 0 0 1 42 0" />
      <circle cx="32" cy="24" r="2.5" />
      <path d="M19 41a13 13 0 0 1 7-9" />
      <path d="M14 20c-2-3 2-5 0-8M50 20c-2-3 2-5 0-8M24 15c-2-3 2-5 0-8M40 15c-2-3 2-5 0-8" />
    </>
  ),

  // Entertainment — ngoma drum with crossed sticks
  entertainment: (
    <>
      <ellipse cx="32" cy="24" rx="17" ry="5" />
      <path d="M15 24v22c0 3.3 7.6 6 17 6s17-2.7 17-6V24" />
      <path d="M15 28l5.7 21 5.6-20 5.7 23 5.7-23 5.6 20L49 28" />
      <path d="M9 6l16 15M55 6L39 21" />
      {dot(9, 6, 2.4)}
      {dot(55, 6, 2.4)}
    </>
  ),

  // Lighting, trussing & production — spotlight on a truss
  lighting_trussing_production: (
    <>
      <path d="M4 8h56M4 15h56" />
      <path d="M4 15l7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7" />
      <path d="M32 15v5" />
      <rect x="25" y="20" width="14" height="13" rx="3" />
      <path d="M27 33h10" />
      <path d="M26 37l-10 19M38 37l10 19M32 38v18" strokeDasharray="2 4" />
      <path d="M8 58h48" />
    </>
  ),

  // Photo booths — photo strip and a glasses prop
  photo_booths: (
    <>
      <rect x="10" y="6" width="26" height="52" rx="2" />
      <rect x="14" y="10" width="18" height="12" rx="1" />
      <rect x="14" y="26" width="18" height="12" rx="1" />
      <rect x="14" y="42" width="18" height="12" rx="1" />
      <path d="M20 18c2 1.5 4 1.5 6 0M20 34c2 1.5 4 1.5 6 0M20 50c2 1.5 4 1.5 6 0" />
      <circle cx="45" cy="26" r="5" />
      <circle cx="56" cy="26" r="4" />
      <path d="M50 26h2" />
      <path d="M55 30l3 26" />
    </>
  ),

  // Bridal shoes & accessories — stiletto and a pearl string
  bridal_shoes_accessories: (
    <>
      <path d="M6 50c0-4 4-6 10-6 7 0 11-4 15-10l8-11c2-3 6-3 8 0 3 4 6 9 7 13" />
      <path d="M6 50c0 2 2 3 4 3h16c6 0 11-6 15-12l5-5h8" />
      <path d="M50 36l2 20h2V36" />
      <circle cx="22" cy="44" r="2" />
      <circle cx="10" cy="12" r="1.8" />
      <circle cx="14.5" cy="17" r="1.8" />
      <circle cx="20" cy="20" r="1.8" />
      <circle cx="26" cy="20" r="1.8" />
      <circle cx="31.5" cy="17" r="1.8" />
      <circle cx="36" cy="12" r="1.8" />
    </>
  ),

  // Tents, parasols & shelters — scalloped marquee with flags
  tents_parasols_shelters: (
    <>
      <path d="M3 30L18 13l14 17 14-17 15 17" />
      <path d="M18 13V7M46 13V7" />
      {dot(18, 6, 1.8)}
      {dot(46, 6, 1.8)}
      <path d="M8 30v26h48V30" />
      <path d="M8 30c1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0 1.5 3 4.5 3 6 0" />
      <path d="M20 34c0 10 3 17 8 22M44 34c0 10-3 17-8 22" />
      <path d="M32 33v23" />
    </>
  ),

  // Traditional attire — gomesi: puffed peaked shoulders and a waist sash
  traditional_attire: (
    <>
      <path d="M22 19c-3-4-9-6-15-4-1.5 3-1 6 1 8 4 0 9 1 15 4z" />
      <path d="M12 16.5c1 2 1.5 4 1 6.5" />
      <path d="M42 19c3-4 9-6 15-4 1.5 3 1 6-1 8-4 0-9 1-15 4z" />
      <path d="M52 16.5c-1 2-1.5 4-1 6.5" />
      <path d="M22 19h20" />
      <path d="M26 19l6 7 6-7" />
      <path d="M22 19l1 14M42 19l-1 14" />
      <path d="M21 33h22v6H21z" />
      <path d="M43 35l7 3-7 3" />
      <path d="M23 39l-7 19h32l-7-19" />
      <path d="M29 42l-2 16M35 42l2 16" />
    </>
  ),

  // MC — microphone with sound waves
  mc: (
    <>
      <rect x="25" y="6" width="14" height="24" rx="7" />
      <path d="M25 14h14M25 20h14" />
      <path d="M18 24a14 14 0 0 0 28 0" />
      <path d="M32 38v12M24 56h16M32 50v6" />
      <path d="M12 14a16 16 0 0 0 0 18M7 10a22 22 0 0 0 0 26" />
      <path d="M52 14a16 16 0 0 1 0 18M57 10a22 22 0 0 1 0 26" />
    </>
  ),

  // Beauticians — hand mirror with sparkle
  beauticians: (
    <>
      <rect x="10" y="36" width="16" height="20" rx="2" />
      <rect x="12.5" y="27" width="11" height="9" rx="1" />
      <path d="M12.5 27v-9l11-6v15" />
      <path d="M10 44h16" />
      <path d="M31 36a13 13 0 0 1 26 0" />
      <circle cx="44" cy="45" r="13" />
      <circle cx="44" cy="45" r="8" />
      <path d="M40 42a4 4 0 0 1 3-2.5" />
      <path d="M53 6v6M50 9h6" />
    </>
  ),

  // Cakes — three-tier wedding cake on a stand
  cakes: (
    <>
      <rect x="22" y="16" width="20" height="10" rx="2" />
      <rect x="16" y="26" width="32" height="11" rx="2" />
      <rect x="10" y="37" width="44" height="13" rx="2" />
      <path d="M16 31c2.7 2 5.3 2 8 0 2.7 2 5.3 2 8 0 2.7 2 5.3 2 8 0 2.7 2 5.3 2 8 0" />
      <path d="M10 43c3.7 2.5 7.3 2.5 11 0 3.7 2.5 7.3 2.5 11 0 3.7 2.5 7.3 2.5 11 0 3.7 2.5 7.3 2.5 11 0" />
      <path d="M6 50h52M26 50l-2 6h16l-2-6" />
      <path
        d="M32 15c-1.6-2.6-6-1.4-4 1.8l4 3.2 4-3.2c2-3.2-2.4-4.4-4-1.8z"
        transform="translate(0 -6)"
      />
    </>
  ),

  // Makeup artist — palette and brush
  makeup_artist: (
    <>
      <rect x="6" y="30" width="36" height="24" rx="4" />
      <circle cx="15" cy="38" r="3.2" />
      <circle cx="24" cy="38" r="3.2" />
      <circle cx="33" cy="38" r="3.2" />
      <circle cx="15" cy="47" r="3.2" />
      <circle cx="24" cy="47" r="3.2" />
      <circle cx="33" cy="47" r="3.2" />
      <path d="M53 5l5 5-13 13-5-5z" />
      <path d="M40 18l5 5-3.5 3.5-5-5z" />
      <path d="M37 22c-5 1-8 5-8 10 5 0 9-3 10-8" />
    </>
  ),

  // Tea & coffee — cup on saucer with steam
  tea_coffee: (
    <>
      <path d="M12 26h32v11a13 13 0 0 1-13 13h-6a13 13 0 0 1-13-13z" />
      <path d="M44 30h4a6 6 0 0 1 0 12h-5" />
      <path d="M6 54h46" />
      <path d="M10 54c2 3 6 4 10 4h18c4 0 8-1 10-4" />
      <path d="M20 20c-2-3 2-5 0-8M28 20c-2-3 2-5 0-8M36 20c-2-3 2-5 0-8" />
    </>
  ),

  // Photographer — camera
  photographer: (
    <>
      <rect x="6" y="20" width="52" height="34" rx="4" />
      <path d="M22 20l4-8h12l4 8" />
      <circle cx="32" cy="37" r="11" />
      <circle cx="32" cy="37" r="6" />
      <path d="M27.5 33a5.5 5.5 0 0 1 4-2" />
      <rect x="46" y="25" width="7" height="4" rx="1" />
      <path d="M11 16h7" />
    </>
  ),

  // Venue — pillared hall with steps
  venue: (
    <>
      <path d="M6 22L32 8l26 14z" />
      <circle cx="32" cy="16.5" r="2" />
      <path d="M8 22h48M8 27h48" />
      <path d="M13 27v23M21 27v23M43 27v23M51 27v23" />
      <path d="M28 50V39a4 4 0 0 1 8 0v11" />
      <path d="M6 50h52M3 56h58" />
    </>
  ),

  // DJ — turntable
  dj: (
    <>
      <rect x="5" y="12" width="54" height="40" rx="4" />
      <circle cx="27" cy="32" r="14" />
      <circle cx="27" cy="32" r="4" />
      {dot(27, 32, 1.2)}
      <path d="M18 27a10 10 0 0 1 5-5M36 37a10 10 0 0 1-5 5" />
      <circle cx="50" cy="19" r="2.2" />
      <path d="M50 21v15l-7 5" />
      <path d="M46 46h8" />
    </>
  ),

  // PA — speaker cabinet with waves
  pa: (
    <>
      <rect x="16" y="6" width="32" height="52" rx="3" />
      <circle cx="32" cy="40" r="10" />
      <circle cx="32" cy="40" r="4" />
      <circle cx="32" cy="18" r="5" />
      {dot(32, 18, 1.6)}
      <path d="M10 28c-3 4-3 12 0 16M5 24c-5 6-5 18 0 24" />
      <path d="M54 28c3 4 3 12 0 16M59 24c5 6 5 18 0 24" />
    </>
  ),

  // Videographer — cine camera with reels
  videographer: (
    <>
      <rect x="6" y="24" width="36" height="26" rx="4" />
      <path d="M42 32l14-8v26l-14-8" />
      <circle cx="15" cy="15" r="7" />
      <circle cx="32" cy="15" r="7" />
      {dot(15, 15, 1.4)}
      {dot(32, 15, 1.4)}
      {dot(13, 31, 1.8)}
      <path d="M12 42h16" />
    </>
  ),
};
