import Image, { type ImageProps } from 'next/image';

/**
 * Drop-in `next/image` with a one-shot fade + gentle scale-down entrance the
 * first time it enters the viewport. Built for full-bleed `fill` decorative
 * photos, where ScrollReveal can't be used as a wrapper: a `fill` image is
 * `position: absolute`, so a transform on a wrapping element would become its
 * containing block and break the sizing. The image itself carries the
 * `data-reveal="image"` marker instead; the site-wide runtime in
 * `@/lib/motion` does the rest. Visible without JS; no client bundle cost.
 */
export default function MotionImage({ alt, ...props }: ImageProps) {
  return <Image {...props} alt={alt} data-reveal="image" suppressHydrationWarning />;
}
