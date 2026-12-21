/**
 * The surface every marketplace card shares (Discover vendors, Offers): a
 * gentle lift and gold edge on hover for mouse users only, a focus ring when
 * the card's stretched link has keyboard focus, and no motion for people who
 * asked for less. `.dv-cover-img` is the cover photo (see VendorCover).
 */
export const marketplaceCardSx = {
  position: 'relative',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: 3,
  overflow: 'hidden',
  transition: 'transform .2s ease, box-shadow .2s ease, border-color .2s ease',
  '@media (hover: hover)': {
    '&:hover': {
      transform: 'translateY(-3px)',
      boxShadow: '0 12px 28px -12px rgba(16, 24, 40, .25)',
      borderColor: 'secondary.main',
    },
    '&:hover .dv-cover-img': { transform: 'scale(1.05)' },
  },
  '&:has(.dv-card-link:focus-visible)': {
    outline: '2px solid',
    outlineColor: 'secondary.main',
    outlineOffset: 2,
  },
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
    '&:hover': { transform: 'none' },
    '& .dv-cover-img': { transition: 'none' },
  },
} as const;

/** The stretched link: the card's one real anchor, its ::after covering the card. */
export const stretchedLinkSx = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  outline: 'none',
  '&::after': { content: '""', position: 'absolute', inset: 0, zIndex: 1 },
} as const;

/**
 * Column count follows the room the grid actually has, not the viewport:
 * `auto-fill` with a 260px floor gives 1 column on a phone, 2 on a tablet or
 * beside a sidebar, 3–4 on wide screens. `min(100%, …)` keeps a single column
 * from overflowing a very narrow phone.
 */
export const MARKETPLACE_GRID_SX = {
  display: 'grid',
  gap: { xs: 2, md: 2.5 },
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
} as const;
