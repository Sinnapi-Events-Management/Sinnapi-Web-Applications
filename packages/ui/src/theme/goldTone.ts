/**
 * The soft gold "tonal" look for small labels — the posts kit, Discover's
 * category pills and initials monograms. Originally: the category
 * pill and a person's initials avatar. It follows the current design-system
 * pattern (Atlassian, Stripe, Linear): a very pale tint of the hue, text in a
 * deep shade of the same hue, and a hairline border so it holds its edge on
 * white.
 *
 * Contrast (WCAG 2.2): light #6B4E0A on #FBF6E9 = 7.2:1 (AAA). Dark #F3DFA6 on
 * the dark card ≈ 11:1. The old pair (#a2770a on #FAE3A2) was 3.2:1, which
 * failed AA.
 */
export const GOLD_TONE = {
  light: { bg: '#FBF6E9', fg: '#6B4E0A', border: '#EFE3C4' },
  dark: {
    bg: 'rgba(246, 208, 100, 0.10)',
    fg: '#F3DFA6',
    border: 'rgba(246, 208, 100, 0.24)',
  },
} as const;

export const goldToneSx = {
  bgcolor: GOLD_TONE.light.bg,
  color: GOLD_TONE.light.fg,
  border: '1px solid',
  borderColor: GOLD_TONE.light.border,
  '[data-mui-color-scheme="dark"] &': {
    bgcolor: GOLD_TONE.dark.bg,
    color: GOLD_TONE.dark.fg,
    borderColor: GOLD_TONE.dark.border,
  },
} as const;
