/**
 * Button sizing for the posts kit. The app themes force 1.25rem text on every
 * Button size, which makes card actions outweigh the post itself. Inside the
 * posts UI, buttons are deliberately quieter:
 *
 * - `sm`: actions inside a post card or list row (Request quote, Follow).
 * - `md`: the author profile header, which sits a step higher in the page.
 *
 * The visible pill is short. An invisible ::after strip stretches the tap area
 * to 44px tall (WCAG 2.5.5), so it still meets the touch-target guidance.
 */
const SIZES = {
  sm: { height: 34, fontSize: '0.95rem', px: 1.75, icon: 18 },
  md: { height: 38, fontSize: '1.05rem', px: 2.25, icon: 20 },
} as const;

export type PostButtonSize = keyof typeof SIZES;

export function postButtonSx(size: PostButtonSize = 'sm') {
  const s = SIZES[size];
  const reach = Math.max(0, (44 - s.height) / 2);
  return {
    position: 'relative',
    borderRadius: 999,
    minHeight: s.height,
    height: s.height,
    minWidth: 0,
    px: s.px,
    py: 0,
    fontSize: s.fontSize,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: '0.2px',
    whiteSpace: 'nowrap',
    flex: 'none',
    '& .MuiButton-startIcon': { mr: 0.75, ml: -0.25 },
    '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: s.icon },
    '&::after': {
      content: '""',
      position: 'absolute',
      left: 0,
      right: 0,
      top: -reach,
      bottom: -reach,
    },
  } as const;
}
