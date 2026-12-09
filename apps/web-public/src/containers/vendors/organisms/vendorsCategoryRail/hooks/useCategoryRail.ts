'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Scroll behaviour for the category row: which arrows to show, how far they
 * scroll, keeping the selected tile in view, and the two "it scrolls" cues
 * (the swipe hint and the progress bar).
 *
 * Edge state is derived from the scroll position (with a 4px tolerance for
 * sub-pixel rounding) and re-measured on resize, so the arrows are correct on
 * first paint at any width and after rotation — not just after the first scroll.
 * Touch devices never need the arrows, but the same flags drive the edge fades.
 *
 * The progress bar is written straight to the DOM through `progressRef`, not
 * through state: `scroll` fires every frame, and routing it through React would
 * re-render every tile in the row on each one.
 *
 * `interacted` flips on the visitor's own touch, wheel or arrow press — never
 * on the programmatic scroll that centres the selected tile, or the swipe hint
 * would vanish before anyone had swiped.
 */
export function useCategoryRail(selected: string | undefined) {
  const railRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [interacted, setInteracted] = useState(false);

  const markInteracted = useCallback(() => setInteracted(true), []);

  const measure = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft < max - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));

    const bar = progressRef.current;
    if (bar) {
      const scrollable = max > 4;
      // Thumb length = share of the row on screen; position = how far along.
      const ratio = scrollable ? el.clientWidth / el.scrollWidth : 1;
      const along = scrollable ? Math.min(1, Math.max(0, el.scrollLeft / max)) : 0;
      bar.style.width = `${ratio * 100}%`;
      // translateX % is relative to the thumb itself: travel = (track/thumb − 1).
      bar.style.transform = `translateX(${along * (1 / ratio - 1) * 100}%)`;
      const track = bar.parentElement;
      if (track) track.style.visibility = scrollable ? 'visible' : 'hidden';
    }
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  // A category chosen from a shared link, the hero chips or the back button may
  // sit far off-screen; bring it into the middle so the selection is visible.
  useEffect(() => {
    const el = railRef.current;
    const tile = el?.querySelector<HTMLElement>('[data-active="true"]');
    if (!el || !tile) return;
    const target = tile.offsetLeft - (el.clientWidth - tile.offsetWidth) / 2;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: Math.max(0, target), behavior: reduce ? 'auto' : 'smooth' });
  }, [selected]);

  const scrollByPage = useCallback((direction: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    setInteracted(true);
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  }, []);

  return { railRef, progressRef, edges, interacted, markInteracted, measure, scrollByPage };
}
