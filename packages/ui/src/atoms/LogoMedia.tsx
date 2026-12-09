'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';

export type LogoMediaProps = {
  src: string;
  alt: string;
  /** Height of the media area in px (responsive object allowed). */
  height: number | Record<string, number>;
  className?: string;
  sx?: SxProps<Theme>;
  /**
   * Rendered in place of the plate when the image fails to load (a deleted
   * or mis-pointed file), so a card never shows the browser's broken-image
   * icon and raw alt text. Omit to keep the old behaviour.
   */
  fallback?: ReactNode;
};

/** The plate behind a logo: warm paper, the same in light and dark mode. */
export const LOGO_PLATE = '#F7F5F2';

/**
 * A vendor's business logo as a card's media: the whole image, centred and
 * contained on a light plate — never cropped like a cover photo, never
 * stretched. The plate stays light in dark mode on purpose: most logos are
 * dark ink, and a transparent one would disappear on a dark card.
 */
export function LogoMedia({ src, alt, height, className, sx, fallback }: LogoMediaProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  // A server-rendered <img> can fail before hydration attaches onError; catch
  // that case by checking for a finished load with no pixels.
  useEffect(() => {
    const img = imgRef.current;
    if (fallback && img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [fallback]);
  if (failed && fallback) return <>{fallback}</>;

  return (
    <Box
      sx={[
        {
          height,
          width: '100%',
          bgcolor: LOGO_PLATE,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          p: 3,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        component="img"
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        className={className}
        onError={fallback ? () => setFailed(true) : undefined}
        sx={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          display: 'block',
          transition: 'transform .4s ease',
        }}
      />
    </Box>
  );
}
