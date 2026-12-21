import { Box, Skeleton, Stack, Typography } from '@sinnapi/ui';
import StarRounded from '@mui/icons-material/StarRounded';
import { goldToneSx } from '@sinnapi/ui/tokens';
import type { VendorSearchCardModel } from '@/lib/types';
import { QuietPanel } from '@sinnapi/ui/router';
import ListRow from '../molecules/ListRow';
import InlineEmpty from '../molecules/InlineEmpty';

type Props = {
  vendors: VendorSearchCardModel[];
  total: number;
  loading: boolean;
};

/** Up to two initials from a business name. */
function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join('') || 'S'
  );
}

/** A 36px round thumbnail: logo, else work photo, else initials. */
function VendorThumb({ vendor }: { vendor: VendorSearchCardModel }) {
  const src = vendor.primary_image_url ?? vendor.cover_image_url;
  return (
    <Box
      sx={{
        ...goldToneSx,
        width: 36,
        height: 36,
        borderRadius: '50%',
        flexShrink: 0,
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        fontSize: 13,
        fontWeight: 700,
      }}
    >
      {src ? (
        <Box
          component="img"
          src={src}
          alt=""
          loading="lazy"
          sx={{
            width: '100%',
            height: '100%',
            objectFit: vendor.primary_image_url ? 'contain' : 'cover',
            bgcolor: '#fff',
          }}
        />
      ) : (
        initials(vendor.business_name)
      )}
    </Box>
  );
}

/**
 * The client's saved vendors (user's choice, 2026-12-20): a few rows and a
 * link to Discover's "Saved only" view for the rest. Read through the same
 * search RPC as that view, so the two always agree.
 */
export default function SavedVendorsPanel({ vendors, total, loading }: Props) {
  return (
    <QuietPanel
      title="Saved vendors"
      meta={total > 0 ? total : undefined}
      link={total > 0 ? { to: '/discover?saved=1', label: 'View all' } : undefined}
      flush={!loading && vendors.length > 0}
    >
      {loading ? (
        <Stack spacing={0.5}>
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="55%" />
        </Stack>
      ) : vendors.length === 0 ? (
        <InlineEmpty
          text="Tap the heart on a vendor to shortlist them here."
          cta={{ to: '/discover', label: 'Discover vendors' }}
        />
      ) : (
        vendors.map((vendor) => (
          <ListRow
            key={vendor.id}
            to={`/discover/vendors/${vendor.slug}`}
            leading={<VendorThumb vendor={vendor} />}
            title={vendor.business_name}
            subtitle={
              [vendor.base_city, vendor.categories[0]].filter(Boolean).join(' · ') || undefined
            }
            trailing={
              vendor.review_count > 0 ? (
                <Stack direction="row" spacing={0.25} alignItems="center" sx={{ flexShrink: 0 }}>
                  <StarRounded sx={{ fontSize: 16, color: '#E0A100' }} aria-hidden />
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ fontVariantNumeric: 'lining-nums' }}
                  >
                    {Number(vendor.avg_rating).toFixed(1)}
                  </Typography>
                </Stack>
              ) : undefined
            }
          />
        ))
      )}
    </QuietPanel>
  );
}
