'use client';
import { useEffect, useState } from 'react';
import { STICKY_CTA_ATTR } from '@/lib/stickyCta';

/**
 * Below `md`. A media-query string rather than the theme because `matchMedia`
 * is what listens; `useMediaQuery` would re-render on every resize tick to say
 * something CSS already knows.
 */
const COMPACT = '(max-width: 899.95px)';

/**
 * Whether a page's fixed phone action bar should be up: the viewport is
 * compact and NONE of the anchors — the page's own on-screen copies of the
 * same action — is visible. The bar never shows a second copy of a button the
 * reader can already see; it covers the stretches in between.
 *
 * Each observer fires once on observe, so the answer is right on arrival,
 * including for a deep link that restores scroll part-way down. While up, it
 * publishes itself on `<body>` (`@/lib/stickyCta`) so the WhatsApp FAB, toast
 * and bottom nav get out of its way.
 */
export function useStickyCtaBar(anchorIds: readonly string[]) {
  const [open, setOpen] = useState(false);
  const key = anchorIds.join('|');

  useEffect(() => {
    const anchors = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (anchors.length === 0) return;

    const compact = window.matchMedia(COMPACT);
    const visible = new Set<Element>();
    const sync = () => setOpen(compact.matches && visible.size === 0);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      sync();
    });
    anchors.forEach((el) => observer.observe(el));
    compact.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      compact.removeEventListener('change', sync);
    };
  }, [key]);

  useEffect(() => {
    if (!open) return;
    document.body.setAttribute(STICKY_CTA_ATTR, 'open');
    return () => document.body.removeAttribute(STICKY_CTA_ATTR);
  }, [open]);

  return open;
}
