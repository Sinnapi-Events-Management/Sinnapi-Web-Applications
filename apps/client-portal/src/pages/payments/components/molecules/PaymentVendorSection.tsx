import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, Button, PhoneRow, Skeleton, Stack, Typography } from '@sinnapi/ui';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import type { PaymentDetail } from '../../hooks/usePaymentDetail';
import DetailSection from '@/components/detail/DetailSection';

type Props = { detail: PaymentDetail; fallbackName: string };

/**
 * Who was paid: logo, name, phone and the way back to their profile.
 *
 * The phone follows the booking page's rule exactly (it is the same
 * `PhoneRow`, fed by the same directory lookup): shown once the booking is
 * confirmed, otherwise a note that says when it will be. Email is never shown.
 */
export default function PaymentVendorSection({ detail, fallbackName }: Props) {
  const { vendor, bookingLoading, contact, contactLoading } = detail;
  const name = vendor?.business_name ?? fallbackName;

  return (
    <DetailSection
      title="Vendor"
      action={
        vendor?.slug ? (
          <Button
            component={RouterLink}
            to={`/discover/vendors/${vendor.slug}`}
            size="small"
            color="inherit"
            endIcon={<OpenInNewIcon sx={{ fontSize: '16px !important' }} />}
            sx={{ color: 'text.secondary' }}
          >
            View profile
          </Button>
        ) : undefined
      }
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0, mb: 1 }}>
        {bookingLoading ? (
          <Skeleton variant="circular" width={48} height={48} />
        ) : (
          // The logo is stored whole, never cropped (business-logo rule), so it
          // sits inside a light plate rather than filling a circle edge to edge.
          <Avatar
            variant="rounded"
            src={vendor?.primary_image_url ?? undefined}
            alt=""
            sx={{
              width: 48,
              height: 48,
              flexShrink: 0,
              borderRadius: 2,
              border: 1,
              borderColor: 'divider',
              bgcolor: vendor?.primary_image_url ? '#fff' : 'action.hover',
              color: 'text.secondary',
              fontWeight: 700,
              '& img': { objectFit: 'contain', p: 0.5 },
            }}
          >
            {name.charAt(0)}
          </Avatar>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700} noWrap>
            {bookingLoading ? <Skeleton width={180} /> : name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            The business this payment was for
          </Typography>
        </Box>
      </Stack>

      {vendor && (
        <PhoneRow
          phone={contact?.phone}
          visible={Boolean(contact?.contact_visible)}
          unresolved={contactLoading || !contact}
          withheldNote="Shared once your booking is confirmed"
        />
      )}
    </DetailSection>
  );
}
