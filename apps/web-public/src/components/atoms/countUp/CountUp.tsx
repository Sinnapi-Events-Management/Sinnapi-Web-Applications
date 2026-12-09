'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type CountUpProps = {
  /** Final value. This is what the server renders and what no-JS users see. */
  value: number;
  /** Decimal places to show (e.g. 1 for a 4.9 rating). */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Animation length in ms. */
  duration?: number;
};

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

/**
 * Number that counts up from zero the first time it scrolls into view.
 * The server renders the real value; the client only rewinds it to 0 before
 * first paint when it can actually animate (IntersectionObserver present,
 * motion allowed), so the figure is never wrong or blank. Screen readers get
 * the final value via aria-label throughout.
 */
export default function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1400,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  const format = (n: number) =>
    `${prefix}${n.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    setDisplay(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          setDisplay(value * easeOutExpo(t));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span
      ref={ref}
      aria-label={format(value)}
      style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
    >
      <span aria-hidden>{format(display)}</span>
    </span>
  );
}
