import NextLink from 'next/link';
import { Box, Typography, Chip, Stack } from '@sinnapi/ui/atoms';
import { Card, CardActionArea, CardContent } from '@sinnapi/ui/molecules';
import { Place as PlaceIcon, Star } from '@mui/icons-material';
import { common, palette, withAlpha } from '@sinnapi/ui/tokens';
import { useVendorCard } from '@/components/molecules/vendorCard/hooks/useVendorCard';
import VendorCardMedia from '@/components/molecules/vendorCard/atoms/VendorCardMedia';
import RatingLine from '@/components/molecules/vendorCard/atoms/RatingLine';
import VendorCardName from '@/components/molecules/vendorCard/atoms/VendorCardName';
import PartnerSeal from '@/components/molecules/vendorCard/atoms/PartnerSeal';
import { GOLD_FILL, goldFillLabel } from '@/lib/sx';
import type { VendorListingModel } from '@/lib/types';

const GOLD = palette.light.secondary;

/**
 * Premium card for a paid/featured vendor. Visually elevated above the standard
 * VendorCard with a gold accent border, a "Featured" ribbon and a soft gold glow
 * on hover, so paid placements read as a distinct, higher tier. Display values
 * (price, image) are derived by the shared `useVendorCard` hook to stay in sync
 * with the listing card.
 */
export default function FeaturedVendorCard({ vendor }: { vendor: VendorListingModel }) {
  const { price, image, isLogo } = useVendorCard(vendor);
  // The RPC returns categories already alphabetised; the card has room for one,
  // and the overline is a scanning cue rather than a full inventory.
  const [category] = vendor.categories;

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        overflow: 'hidden',
        borderColor: withAlpha(GOLD.main, 0.45),
        boxShadow: `0 1px 0 ${withAlpha(GOLD.main, 0.25)}`,
        transition: 'transform .25s ease, box-shadow .25s ease, border-color .25s ease',
        '&:hover': {
          transform: 'translateY(-5px)',
          borderColor: GOLD.main,
          boxShadow: `0 18px 38px -18px ${withAlpha(GOLD.dark, 0.6)}`,
        },
        '&:hover .featured-card-media': { transform: 'scale(1.07)' },
      }}
    >
      <CardActionArea
        component={NextLink}
        href={`/vendors/${vendor.slug}`}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden' }}>
          <Box className="featured-card-media" sx={{ transition: 'transform .45s ease' }}>
            <VendorCardMedia src={image} name={vendor.business_name} isLogo={isLogo} height={200} />
          </Box>
          {/* Bottom scrim keeps the ribbon + any bright photo legible. */}
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `linear-gradient(to top, ${withAlpha(common.black, 0.3)} 0%, transparent 45%)`,
            }}
          />
          {/* Gold "Featured" ribbon — the paid-placement signal. */}
          <Chip
            size="small"
            icon={<Star sx={{ color: 'inherit !important', fontSize: 16 }} />}
            label="Featured"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              fontWeight: 700,
              letterSpacing: 0.3,
              // White on the deep gold fill (light) / dark ink on the bright
              // gold (dark) — the site-wide gold-fill rule in lib/sx.
              ...goldFillLabel,
              boxShadow: `0 6px 16px -8px ${withAlpha(GOLD_FILL, 0.8)}`,
              '& .MuiChip-icon': { color: 'inherit' },
            }}
          />
        </Box>

        <CardContent sx={{ width: '100%', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          {category && (
            <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>
              {category}
            </Typography>
          )}

          <VendorCardName name={vendor.business_name} />
          {vendor.partner_plan && <PartnerSeal planKey={vendor.partner_plan} />}

          {vendor.base_city && (
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ color: 'text.secondary', mt: 0.5 }}
            >
              <PlaceIcon fontSize="inherit" />
              <Typography variant="body2">{vendor.base_city}</Typography>
            </Stack>
          )}

          <RatingLine avg={vendor.avg_rating} count={vendor.review_count} />

          {price && (
            <Typography variant="body2" sx={{ mt: 'auto', pt: 1.5 }}>
              <Box component="span" color="text.secondary">
                From{' '}
              </Box>
              <Box component="span" fontWeight={700}>
                {price}
              </Box>
            </Typography>
          )}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
