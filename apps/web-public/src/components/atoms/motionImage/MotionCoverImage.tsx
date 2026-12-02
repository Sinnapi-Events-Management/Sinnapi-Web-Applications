import { Box } from '@sinnapi/ui/atoms';

export type MotionCoverImageProps = {
  src: string;
  alt: string;
  sx?: Record<string, unknown>;
};

/**
 * Plain `<img>` counterpart to MotionImage, for cover photos whose URL is
 * arbitrary (Supabase storage / CMS) and so bypasses next/image's optimizer —
 * see EventDetailHero / VendorDetailHero. Same `data-reveal="image"` entrance
 * driven by the site-wide runtime in `@/lib/motion`; absolutely positioned to
 * fill its parent, so the marker sits on the image rather than a wrapper.
 */
export default function MotionCoverImage({ src, alt, sx }: MotionCoverImageProps) {
  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      data-reveal="image"
      suppressHydrationWarning
      sx={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        ...sx,
      }}
    />
  );
}
