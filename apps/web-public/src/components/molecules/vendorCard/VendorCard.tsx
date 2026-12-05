import NextLink from 'next/link';
import { Box, Typography, Chip, Stack } from '@sinnapi/ui/atoms';
import { Card, CardActionArea, CardContent } from '@sinnapi/ui/molecules';
import VerifiedIcon from '@mui/icons-material/Verified';
import PlaceIcon from '@mui/icons-material/Place';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { common, withAlpha } from '@sinnapi/ui/tokens';
import type { VendorCardModel } from '@/lib/types';
import { goldFillLabel } from '@/lib/sx';
import { useVendorCard } from './hooks/useVendorCard';
import CategoryChips from './atoms/CategoryChips';
import VendorCardMedia from './atoms/VendorCardMedia';
import RatingLine from './atoms/RatingLine';

/**
 * Presentational Server Component for a single vendor in a listing grid.
 * Display values are derived by useVendorCard so this stays purely declarative.
 * On hover the whole card lifts and the cover gently zooms (GPU-only transforms)
 * to match the events feed's tactile, scannable rhythm.
 *
 * `categories` is optional: surfaces that join them (the home featured rail, via
 * `list_featured_vendors_public`) get a chip row, plain listings stay unchanged.
 */
export default function VendorCard({
  vendor,
  categories = [],
}: {
  vendor: VendorCardModel;
  categories?: string[];
}) {
  const { price, image, isLogo } = useVendorCard(vendor);

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        overflow: 'hidden',
        transition: 'transform .25s ease, box-shadow .25s ease, border-color .25s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 6,
          borderColor: 'primary.main',
        },
        '&:hover .vendor-card-media': { transform: 'scale(1.06)' },
        '&:hover .vendor-card-cta svg': { transform: 'translateX(3px)' },
      }}
    >
      <CardActionArea
        component={NextLink}
        href={`/vendors/${vendor.slug}`}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden' }}>
          <VendorCardMedia src={image} name={vendor.business_name} isLogo={isLogo} height={180} />
          {!isLogo && (
            // Bottom scrim so the badge stays legible over bright photos.
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                background: `linear-gradient(to top, ${withAlpha(common.black, 0.28)} 0%, transparent 42%)`,
              }}
            />
          )}
          {vendor.is_featured && (
            <Chip
              size="small"
              color="secondary"
              label="Featured"
              sx={{ ...goldFillLabel, position: 'absolute', top: 12, left: 12, fontWeight: 600 }}
            />
          )}
        </Box>
        <CardContent sx={{ width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Typography variant="h6" noWrap>
              {vendor.business_name}
            </Typography>
            <VerifiedIcon fontSize="small" color="primary" titleAccess="Verified vendor" />
          </Stack>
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
          <CategoryChips categories={categories} />
          <RatingLine avg={vendor.avg_rating} count={vendor.review_count} />
          <Box sx={{ flex: 1 }} />
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mt: 1.5, pt: 1.25, borderTop: 1, borderColor: 'divider' }}
          >
            {price ? (
              <Typography variant="body2" component="p">
                <Box component="span" color="text.secondary">
                  From{' '}
                </Box>
                <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {price}
                </Box>
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Price on request
              </Typography>
            )}
            <Stack
              direction="row"
              spacing={0.25}
              alignItems="center"
              className="vendor-card-cta"
              sx={{
                color: 'primary.main',
                fontWeight: 600,
                fontSize: 14,
                '[data-mui-color-scheme="dark"] &': { color: 'primary.light' },
              }}
            >
              <span>View</span>
              <ArrowForwardRounded sx={{ fontSize: 16, transition: 'transform .25s ease' }} />
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
