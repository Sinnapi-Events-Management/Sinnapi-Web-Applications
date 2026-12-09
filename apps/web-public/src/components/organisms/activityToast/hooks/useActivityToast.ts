'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { listRecentActivity } from '@/lib/queries';
import type { RecentActivity } from '@/lib/types';

/** First toast after this long on the site, so it never greets a visitor. */
const FIRST_DELAY_MS = 8_000;
/** How long one toast stays up. */
const VISIBLE_MS = 6_000;
/** Gap between toasts. */
const GAP_MS = 20_000;
/** The first toast waits until the visitor has scrolled this far, so it
 *  never covers a hero call-to-action on the first screen. */
const MIN_SCROLL_PX = 480;
/** Never more than this many in one visit — it's a signal, not a feed. */
const MAX_PER_SESSION = 4;

const STORAGE_KEY = 'sinnapi-activity-toast';

/** Pages where a toast would interrupt a task (forms, auth, utility pages). */
const QUIET_PREFIXES = [
  '/sign-in',
  '/sign-up',
  '/apply/register',
  '/contact',
  '/maintenance',
  '/unsubscribe',
  '/subscription',
];

type SessionState = { shown: number; dismissed: boolean };

function readSession(): SessionState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as SessionState;
  } catch {
    /* storage blocked — fall through to a fresh state */
  }
  return { shown: 0, dismissed: false };
}

function writeSession(state: SessionState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* best effort */
  }
}

/**
 * Drives the recent-activity toast: fetches real rows once (lazily, after the
 * first delay, so it never competes with page load), then cycles through them
 * on a slow timer. Session-capped and fully stoppable — dismissing it ends it
 * for the rest of the visit. Pauses on quiet pages and while the tab is hidden.
 */
export function useActivityToast() {
  const pathname = usePathname();
  const quiet = QUIET_PREFIXES.some((p) => pathname?.startsWith(p));

  const [items, setItems] = useState<RecentActivity[] | null>(null);
  const [current, setCurrent] = useState<RecentActivity | null>(null);
  const [open, setOpen] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  /** The current cycle's "show the next one" step, so release() can resume it. */
  const nextRef = useRef<() => void>(() => {});

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  // Fetch once, lazily.
  useEffect(() => {
    if (readSession().dismissed) return undefined;
    const t = setTimeout(() => {
      listRecentActivity(8).then(setItems, () => setItems([]));
    }, FIRST_DELAY_MS - 1_500);
    return () => clearTimeout(t);
  }, []);

  // Cycle.
  useEffect(() => {
    clear();
    if (!items || items.length === 0 || quiet) {
      setOpen(false);
      return undefined;
    }

    const showNext = () => {
      const session = readSession();
      if (session.dismissed || session.shown >= MAX_PER_SESSION) return;
      if (document.visibilityState !== 'visible') {
        timerRef.current = setTimeout(showNext, GAP_MS);
        return;
      }
      if (indexRef.current === 0 && window.scrollY < MIN_SCROLL_PX) {
        timerRef.current = setTimeout(showNext, 1_000);
        return;
      }
      setCurrent(items[indexRef.current % items.length]);
      indexRef.current += 1;
      setOpen(true);
      writeSession({ ...session, shown: session.shown + 1 });
      timerRef.current = setTimeout(() => {
        setOpen(false);
        timerRef.current = setTimeout(showNext, GAP_MS);
      }, VISIBLE_MS);
    };

    nextRef.current = showNext;
    timerRef.current = setTimeout(showNext, 1_500);
    return clear;
  }, [items, quiet]);

  const dismiss = useCallback(() => {
    clear();
    setOpen(false);
    writeSession({ ...readSession(), dismissed: true });
  }, []);

  /** Hovering or focusing keeps the toast up so it can be read and clicked. */
  const hold = useCallback(() => clear(), []);
  const release = useCallback(() => {
    clear();
    timerRef.current = setTimeout(() => {
      setOpen(false);
      timerRef.current = setTimeout(() => nextRef.current(), GAP_MS);
    }, 2_500);
  }, []);

  return { current, open: open && !quiet, dismiss, hold, release };
}
