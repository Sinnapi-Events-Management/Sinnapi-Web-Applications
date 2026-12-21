import { useState, type ReactNode } from 'react';
import { Box, LogoMedia, alpha } from '@sinnapi/ui';
import VendorMonogram from '../atoms/VendorMonogram';
import SaveButton from '../atoms/SaveButton';

type Props = {
  name: string;
  /** Work photo (`_vendor_cover_url`). */
  coverUrl: string | null;
  /** Business logo (`vendors.primary_image_url`). */
  logoUrl: string | null;
  saved: boolean;
  onToggleSave: () => void;
  /** Overlay at the top-left — a Featured chip, a saving badge. */
  topLeft?: ReactNode;
};

/**
 * A card's media: the vendor's work photo as a cover with their logo in a
 * round badge (user's choice, 2026-12-20). Falls back one step at a time, so a
 * missing or broken file never shows the browser's broken-image icon:
 *
 *   cover photo + logo badge  →  logo on its plate  →  initials monogram
 *
 * The `topLeft` overlay and the heart ride on top of whichever one shows.
 * Shared by Discover's vendor cards and the Offers cards.
 */
export default function VendorCover({
  name,
  coverUrl,
  logoUrl,
  saved,
  onToggleSave,
  topLeft,
}: Props) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [badgeFailed, setBadgeFailed] = useState(false);

  const cover = !coverFailed ? coverUrl : null;
  const logo = logoUrl;
  const monogram = <VendorMonogram name={name} />;

  return (
    <Box
      sx={{
        position: 'relative',
        aspectRatio: '16 / 10',
        overflow: 'hidden',
        bgcolor: (t) => alpha(t.palette.text.primary, 0.06),
      }}
    >
      {cover ? (
        <Box
          component="img"
          className="dv-cover-img"
          src={cover}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform .4s ease',
          }}
        />
      ) : logo ? (
        // The logo whole, on a light plate — never cropped like a photo.
        <LogoMedia
          src={logo}
          alt={`${name} logo`}
          height={0}
          sx={{ height: '100%' }}
          fallback={monogram}
        />
      ) : (
        monogram
      )}

      {/* Top scrim so the chip and heart hold up on bright photos. */}
      {cover && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'linear-gradient(to bottom, rgba(0,0,0,.28) 0%, transparent 35%, transparent 70%, rgba(0,0,0,.18) 100%)',
          }}
        />
      )}

      {topLeft && <Box sx={{ position: 'absolute', top: 10, left: 10 }}>{topLeft}</Box>}

      <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
        <SaveButton vendorName={name} saved={saved} onToggle={onToggleSave} />
      </Box>

      {cover && logo && !badgeFailed && (
        <Box
          sx={{
            position: 'absolute',
            left: 12,
            bottom: 10,
            width: 44,
            height: 44,
            borderRadius: '50%',
            bgcolor: '#FFFFFF',
            border: '2px solid #FFFFFF',
            boxShadow: '0 2px 8px rgba(0,0,0,.25)',
            overflow: 'hidden',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Box
            component="img"
            src={logo}
            alt={`${name} logo`}
            loading="lazy"
            onError={() => setBadgeFailed(true)}
            sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.5 }}
          />
        </Box>
      )}
    </Box>
  );
}
