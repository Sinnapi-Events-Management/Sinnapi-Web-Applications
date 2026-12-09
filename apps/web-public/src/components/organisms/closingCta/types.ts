import type { ElementType, ReactNode } from 'react';

export type CtaAction = { label: string; href: string };

/**
 * One audience's pitch: who it is for, why (ticks), and what to do next.
 * Ticks must be claims the site already makes elsewhere; never invent one here.
 */
export type CtaPanel = {
  /** Outlined glyph in the tinted tile at the top of the card. */
  Icon: ElementType;
  /** Small label naming the audience, e.g. "For event planners". */
  audience: string;
  /** Card heading. Two-card layout only: a single card shows the section title. */
  title?: string;
  ticks: string[];
  /** Filled action. */
  primary: CtaAction;
  /** Optional outlined action beside the filled one. */
  secondary?: CtaAction;
  /** Small print under the actions, e.g. the terms an application accepts. */
  footnote?: ReactNode;
};

export type ClosingCtaProps = {
  title: string;
  subtitle?: string;
  /**
   * One panel: a single wide card for a page with one goal (apply, pricing,
   * sign-up). Two panels: planner and vendor side by side, for a page that
   * speaks to both sides of the marketplace.
   */
  panels: [CtaPanel] | [CtaPanel, CtaPanel];
};
