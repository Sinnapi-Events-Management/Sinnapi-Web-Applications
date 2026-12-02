/**
 * Site-wide reveal-on-scroll runtime.
 *
 * Why not React state per element (the old useEntranceMotion approach)?
 * Every revealed element was server-rendered at opacity 0 and stayed invisible
 * until React hydrated and an effect attached an observer — a blank page with
 * JS disabled, and a visible delay (plus LCP cost) on slow Android.
 *
 * This runtime is the opposite default: content is *visible* in the HTML.
 * A tiny inline script at the end of <body> runs during parse — before React
 * hydrates — and only once it has an IntersectionObserver does it flag
 * `<html data-motion>`, which is what arms the "hidden until revealed" CSS.
 * It then marks each `[data-reveal]` element `data-revealed` as it enters the
 * viewport, and a MutationObserver picks up elements added by client-side
 * navigation. Reduced-motion users never get `data-motion`, so nothing hides.
 *
 * It also sets `<html data-js>` first thing, so CSS can tell a no-JS visit
 * apart (e.g. the home navbar's transparent state needs JS to turn solid).
 *
 * Elements carry `suppressHydrationWarning` because the script adds
 * `data-revealed` before React sees the DOM; React never manages that
 * attribute, so it is never stripped on re-render.
 */

export const REVEAL_ATTR = 'data-reveal';
export const REVEALED_ATTR = 'data-revealed';

/** Visual flavour of an entrance. Mapped to CSS in globals.css. */
export type RevealVariant = 'up' | 'fade' | 'left' | 'right' | 'scale' | 'image';

/** Stagger step and cap — research: ~75ms per card, sequence ≲ 400ms. */
export const STAGGER_STEP_MS = 75;
export const STAGGER_MAX_MS = 450;

/** Delay for the nth item in a list, capped so long grids don't drag. */
export function staggerDelay(index: number, step = STAGGER_STEP_MS): number {
  return Math.min(index * step, STAGGER_MAX_MS);
}

/**
 * Inline script source. Kept dependency-free and ES5-safe-ish (no optional
 * chaining) because it runs before any bundle. Wrapped in try/catch: if
 * anything throws, `data-motion` is never set and content stays visible.
 */
export const REVEAL_SCRIPT = `(function(){try{
var d=document,h=d.documentElement;h.setAttribute('data-js','');
if(!('IntersectionObserver' in window))return;
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var io=new IntersectionObserver(function(es){for(var i=0;i<es.length;i++){var e=es[i];if(e.isIntersecting){e.target.setAttribute('${REVEALED_ATTR}','');io.unobserve(e.target);}}},{threshold:0.12,rootMargin:'0px 0px -6% 0px'});
function scan(root){if(!root||!root.querySelectorAll)return;if(root.hasAttribute&&root.hasAttribute('${REVEAL_ATTR}')&&!root.hasAttribute('${REVEALED_ATTR}'))io.observe(root);var n=root.querySelectorAll('[${REVEAL_ATTR}]:not([${REVEALED_ATTR}])');for(var i=0;i<n.length;i++)io.observe(n[i]);}
scan(d);
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++)if(a[j].nodeType===1)scan(a[j]);}}).observe(d.body,{childList:true,subtree:true});
h.setAttribute('data-motion','');
}catch(_){}})();`;
