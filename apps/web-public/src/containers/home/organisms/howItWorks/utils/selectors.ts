/**
 * Shared selector pieces for the CSS-only audience switch. The radios, the
 * thumb and the panels all hang off one root class, so the wiring lives here
 * once instead of as string literals in three files.
 */
export const ROOT_CLASS = 'home-how';
export const ROOT = `.${ROOT_CLASS}`;

/** At-rule key: only arm the switch where `:has()` works. */
export const HAS_SUPPORT = '@supports selector(:has(*))';

export const radioId = (id: string) => `home-how-${id}`;

/** Hidden from sight, still read by assistive tech and still focusable. */
export const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  p: 0,
  m: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;
