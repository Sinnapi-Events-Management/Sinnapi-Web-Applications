'use client';
import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay, { type AutoplayType } from 'embla-carousel-autoplay';
import type { EmblaCarouselType } from 'embla-carousel';

/** Time each vendor stays in place before the rail moves on. */
const AUTOPLAY_DELAY_MS = 4500;

/** Desktop and up (MUI `md`). */
export const DESKTOP_QUERY = '(min-width: 900px)';

/**
 * Drives the vendors-page featured rail: a looping carousel that moves one
 * vendor at a time, on its own, and holds still while the visitor engages.
 *
 * One vendor per step, not a page: a whole row swapping at once makes the
 * visitor lose the card they were reading; a single card gliding in reads as
 * calm and deliberate.
 *
 * Auto-slides on every device, phones included (product decision, 2026-12-05:
 * with more than one featured vendor the phone rail should move by itself).
 * Baymard's carousel research warns that slides moving under a thumb cause
 * mis-taps, so it pauses the moment the visitor engages: touch/drag
 * (resumes on release), mouse hover and keyboard focus (resume on leave). A
 * manual arrow or dot press restarts the timer, so the next auto-step never
 * lands a beat after the visitor's own. Off entirely for
 * `prefers-reduced-motion`.
 *
 * `staticOnDesktop`: for a few vendors that already fit side by side on a wide
 * screen, embla is switched off from `md` up (its `breakpoints` option), so
 * the very same cards sit still as a row there, with no arrows, while phones
 * keep the moving rail. One set of cards in the DOM, not a grid plus a rail.
 *
 * The plugin array is resolved once; a new identity would make embla
 * reinitialise.
 */
export function useVendorsFeaturedCarousel({ staticOnDesktop = false } = {}) {
  const [plugins] = useState(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return reduceMotion
      ? []
      : [
          Autoplay({
            delay: AUTOPLAY_DELAY_MS,
            stopOnMouseEnter: true,
            stopOnFocusIn: true,
            // false = pause on touch/drag and resume on release, rather than
            // stopping for good after the first swipe.
            stopOnInteraction: false,
          }),
        ];
  });

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
      slidesToScroll: 1,
      duration: 32,
      breakpoints: staticOnDesktop ? { [DESKTOP_QUERY]: { active: false } } : {},
    },
    plugins,
  );

  // Whether the rail is currently switched off (a few vendors on a wide
  // screen). Controls hide then, since there's nothing to move.
  const [isStatic, setIsStatic] = useState(false);
  useEffect(() => {
    if (!staticOnDesktop) return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsStatic(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [staticOnDesktop]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  // Embla turns looping off by itself when every slide already fits (e.g. four
  // vendors on a four-wide desktop track); the arrows must then step aside
  // rather than sit there doing nothing.
  const [canScroll, setCanScroll] = useState({ prev: false, next: false });

  /** Restart the countdown after a manual move, so auto-play doesn't double-step. */
  const resetAutoplay = useCallback(() => {
    (emblaApi?.plugins().autoplay as AutoplayType | undefined)?.reset();
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);
  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);
  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
      resetAutoplay();
    },
    [emblaApi, resetAutoplay],
  );

  const sync = useCallback((api: EmblaCarouselType) => {
    setSelectedIndex(api.selectedScrollSnap());
    setPageCount(api.scrollSnapList().length);
    setCanScroll({ prev: api.canScrollPrev(), next: api.canScrollNext() });
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    // Read our own `emblaApi`, never the listener's argument. Embla (8.6)
    // registers its API with the event emitter only when the carousel is
    // active, so a rail created switched off (`staticOnDesktop` on a wide
    // screen) hands every later `reInit` listener `undefined`, and
    // `api.selectedScrollSnap()` threw.
    const onChange = () => sync(emblaApi);
    onChange();
    emblaApi.on('select', onChange).on('reInit', onChange);
    return () => {
      emblaApi.off('select', onChange).off('reInit', onChange);
    };
  }, [emblaApi, sync]);

  return {
    emblaRef,
    selectedIndex,
    pageCount: isStatic ? 0 : pageCount,
    canScroll: isStatic ? { prev: false, next: false } : canScroll,
    scrollPrev,
    scrollNext,
    scrollTo,
  };
}
