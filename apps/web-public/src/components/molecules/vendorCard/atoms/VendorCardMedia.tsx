'use client';
import { useEffect, useRef, useState } from 'react';
import { Box, LogoMedia } from '@sinnapi/ui/atoms';
import { common, gradientStops, palette, withAlpha } from '@sinnapi/ui/tokens';
import { PLACEHOLDER_IMAGE } from '../hooks/useVendorCard';

type VendorCardMediaProps = {
  src: string;
  name: string;
  isLogo: boolean;
  height: number;
};

/** Up to two initials from a business name ("Nungi cakes" → "NC"). */
function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || 'S'
  );
}

/** Branded stand-in when a vendor's image can't be loaded. */
function Monogram({ name, height }: { name: string; height: number }) {
  return (
    <Box
      role="img"
      aria-label={name}
      sx={{
        height,
        display: 'grid',
        placeItems: 'center',
        background: `radial-gradient(120% 90% at 80% 0%, ${withAlpha(palette.light.secondary.light, 0.18)}, transparent 60%), linear-gradient(135deg, ${palette.light.primary.main}, ${gradientStops.tealDeep})`,
      }}
    >
      <Box
        sx={{
          width: 76,
          height: 76,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          border: `1.5px solid ${withAlpha(palette.light.secondary.light, 0.7)}`,
          color: palette.light.secondary.light,
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.04em',
          bgcolor: withAlpha(common.white, 0.04),
        }}
      >
        {initials(name)}
      </Box>
    </Box>
  );
}

/**
 * Card media for a vendor: the logo on a light plate, or a cover photo —
 * and, when the file is missing or mis-pointed (as on develop, where some
 * rows reference production storage), a branded monogram instead of the
 * browser's broken-image icon and raw alt text.
 */
export default function VendorCardMedia({ src, name, isLogo, height }: VendorCardMediaProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  // Catch a failure that happened before hydration attached onError.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);
  const fallback = <Monogram name={name} height={height} />;

  if (isLogo) {
    return (
      <LogoMedia
        src={src}
        alt={`${name} logo`}
        height={height}
        className="vendor-card-media"
        fallback={fallback}
      />
    );
  }
  // No image at all, or one that failed: the monogram, never a stock graphic.
  if (failed || src === PLACEHOLDER_IMAGE) return fallback;

  return (
    <Box
      component="img"
      ref={imgRef}
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className="vendor-card-media"
      sx={{
        display: 'block',
        width: '100%',
        height,
        objectFit: 'cover',
        bgcolor: 'action.hover',
        transition: 'transform .4s ease',
      }}
    />
  );
}
