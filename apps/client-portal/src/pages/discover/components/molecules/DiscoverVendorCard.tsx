import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, Chip, Link, PartnerSeal, Stack, Typography } from '@sinnapi/ui';
import VerifiedIcon from '@mui/icons-material/Verified';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import { formatMoney } from '@/lib/config';
import type { VendorSearchCardModel } from '@/lib/types';
import VendorCover from '@/components/marketplace/molecules/VendorCover';
import RatingSummary from '@/components/marketplace/atoms/RatingSummary';
import { marketplaceCardSx, stretchedLinkSx } from '@/components/marketplace/schema/cardSx';

type Props = {
  vendor: VendorSearchCardModel;
  saved: boolean;
  onToggleSave: (vendorId: string) => void;
  onRequestQuote: (vendor: { id: string; name: string }) => void;
};

/**
 * One vendor in Discover's grid or Featured rail.
 *
 * The whole card opens the profile, yet it also holds two buttons (save,
 * request quote) — and a button inside a link is invalid HTML that screen
 * readers announce badly. So the card uses the "stretched link" pattern: the
 * business name is the one real link, its ::after covers the card, and the
 * buttons sit above that layer (z-index 2).
 */
export default function DiscoverVendorCard({ vendor, saved, onToggleSave, onRequestQuote }: Props) {
  const to = `/discover/vendors/${vendor.slug}`;
  // One category spelled out, the rest as "+N", so the line never wraps.
  const [firstCategory] = vendor.categories;
  const extra = vendor.categories.length - 1;
  const meta = [
    vendor.base_city,
    firstCategory && (extra > 0 ? `${firstCategory} +${extra}` : firstCategory),
  ].filter(Boolean);

  return (
    <Card variant="outlined" sx={marketplaceCardSx}>
      <VendorCover
        name={vendor.business_name}
        coverUrl={vendor.cover_image_url}
        logoUrl={vendor.primary_image_url}
        saved={saved}
        onToggleSave={() => onToggleSave(vendor.id)}
        topLeft={
          vendor.is_featured ? (
            <Chip
              size="small"
              color="secondary"
              label="Featured"
              sx={{ fontWeight: 700, height: 24 }}
            />
          ) : undefined
        }
      />

      <Stack sx={{ p: 2, pt: 1.75, flex: 1, minWidth: 0 }} spacing={0.75}>
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ minWidth: 0 }}>
          <Link
            component={RouterLink}
            to={to}
            className="dv-card-link"
            underline="none"
            color="text.primary"
            sx={{ ...stretchedLinkSx, fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}
          >
            {vendor.business_name}
          </Link>
          <VerifiedIcon
            color="primary"
            titleAccess="Approved by Sinnapi"
            sx={{ fontSize: 17, flexShrink: 0 }}
          />
        </Stack>

        {vendor.partner_plan && (
          <Box>
            <PartnerSeal planKey={vendor.partner_plan} />
          </Box>
        )}

        {meta.length > 0 && (
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            sx={{ color: 'text.secondary', minWidth: 0 }}
          >
            <PlaceOutlined sx={{ fontSize: 16, flexShrink: 0 }} aria-hidden />
            <Typography variant="body2" noWrap>
              {meta.join(' · ')}
            </Typography>
          </Stack>
        )}

        <RatingSummary avg={vendor.avg_rating} count={vendor.review_count} />

        <Box sx={{ flex: 1 }} />

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          useFlexGap
          gap={1}
          sx={{ pt: 1.25, mt: 0.5, borderTop: 1, borderColor: 'divider' }}
        >
          {vendor.starting_price != null ? (
            <Typography variant="body2" sx={{ fontVariantNumeric: 'lining-nums' }}>
              <Box component="span" color="text.secondary">
                From{' '}
              </Box>
              <Box component="span" fontWeight={700}>
                {formatMoney(vendor.starting_price, vendor.starting_price_currency)}
              </Box>
            </Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Price on request
            </Typography>
          )}
          <Button
            size="small"
            variant="outlined"
            onClick={() => onRequestQuote({ id: vendor.id, name: vendor.business_name })}
            sx={{
              position: 'relative',
              zIndex: 2,
              whiteSpace: 'nowrap',
              borderRadius: 999,
              px: 1.5,
            }}
          >
            Request quote
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
