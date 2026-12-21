import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, Chip, Link, Stack, Typography } from '@sinnapi/ui';
import {
  OfferCodeChip,
  OfferConditions,
  OfferDeadlineChip,
  OfferSavingBadge,
} from '@sinnapi/ui/offers';
import VerifiedIcon from '@mui/icons-material/Verified';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import type { PublicOfferModel } from '@/lib/types';
import VendorCover from '@/components/marketplace/molecules/VendorCover';
import RatingSummary from '@/components/marketplace/atoms/RatingSummary';
import { marketplaceCardSx, stretchedLinkSx } from '@/components/marketplace/schema/cardSx';
import OfferPackageLine from './OfferPackageLine';

type Props = {
  offer: PublicOfferModel;
  saved: boolean;
  onToggleSave: (vendorId: string) => void;
  now: number | undefined;
};

/**
 * One offer, in Discover's card language (user's choice, 2026-12-20: a
 * client-only card; the shared `OfferCard` stays as it is for web-public,
 * admin and the vendor profile).
 *
 * Reads in the order a buyer decides: the saving (big, on the photo), how long
 * it lasts, what it is, who runs it and how good they are, which packages it
 * covers, the catch (conditions), then how to claim it.
 *
 * Stretched link to the vendor's Packages tab; the heart, the code chip and
 * the button sit above it (z-index 2), so the code stays selectable.
 */
export default function OfferDirectoryCard({ offer, saved, onToggleSave, now }: Props) {
  const to = `/discover/vendors/${offer.vendor_slug}?tab=packages`;
  const meta = [offer.vendor_city, offer.category_name].filter(Boolean).join(' · ');

  return (
    <Card variant="outlined" sx={marketplaceCardSx}>
      <VendorCover
        name={offer.vendor_name}
        coverUrl={offer.banner_url ?? offer.vendor_cover_url ?? null}
        logoUrl={offer.vendor_logo_url ?? null}
        saved={saved}
        onToggleSave={() => onToggleSave(offer.vendor_id)}
        topLeft={<OfferSavingBadge offer={offer} tone="solid" size="medium" />}
      />

      <Stack sx={{ p: 2, pt: 1.75, flex: 1, minWidth: 0 }} spacing={1}>
        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          <OfferDeadlineChip endsAt={offer.ends_at} now={now} />
          {offer.is_featured && (
            <Chip size="small" color="secondary" label="Featured" sx={{ fontWeight: 700 }} />
          )}
        </Stack>

        <Link
          component={RouterLink}
          to={to}
          className="dv-card-link"
          underline="none"
          color="text.primary"
          sx={{
            ...stretchedLinkSx,
            whiteSpace: 'normal',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            fontSize: 18,
            fontWeight: 700,
            lineHeight: 1.3,
          }}
        >
          {offer.title}
        </Link>

        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.5} alignItems="center" sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {offer.vendor_name}
            </Typography>
            <VerifiedIcon
              color="primary"
              titleAccess="Approved by Sinnapi"
              sx={{ fontSize: 15, flexShrink: 0 }}
            />
          </Stack>
          {meta && (
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {meta}
            </Typography>
          )}
        </Box>

        <RatingSummary
          avg={Number(offer.vendor_rating ?? 0)}
          count={offer.vendor_review_count ?? 0}
        />

        {offer.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {offer.description}
          </Typography>
        )}

        <OfferPackageLine offer={offer} />

        {/* Before the action on purpose: the minimum spend is what a client
            most needs to have seen, and they stop reading once they click. */}
        <OfferConditions offer={offer} />

        <Box sx={{ flex: 1 }} />

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          useFlexGap
          gap={1}
          sx={{ pt: 1.25, borderTop: 1, borderColor: 'divider' }}
        >
          <Box sx={{ position: 'relative', zIndex: 2, minWidth: 0 }}>
            <OfferCodeChip code={offer.code} isAutomatic={offer.is_automatic} />
          </Box>
          <Button
            size="small"
            variant="outlined"
            component={RouterLink}
            to={to}
            endIcon={<ArrowForwardRounded />}
            sx={{
              position: 'relative',
              zIndex: 2,
              whiteSpace: 'nowrap',
              borderRadius: 999,
              px: 1.5,
            }}
          >
            View packages
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}
