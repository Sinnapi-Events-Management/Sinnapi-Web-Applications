import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, Button, Link, PhoneRow, Stack, Typography } from '@sinnapi/ui';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { QuietPanel } from '@sinnapi/ui/router';
import type { DirectoryProfile, VendorRefModel } from '@/lib/types';
import MessageVendorButton from '../molecules/MessageVendorButton';

type Props = {
  vendor: VendorRefModel | null;
  vendorId: string | null;
  vendorContact: DirectoryProfile | null;
  isVendorContactLoading: boolean;
  onMessageVendor: () => void;
  isMessaging: boolean;
};

/**
 * Who the quote is from and how to reach them, under the summary in the right
 * rail.
 *
 * It takes over from the old "Next steps" card and from the Vendor and Phone
 * rows of the details card, which said the same thing in two places. Like the
 * card it replaces, it only navigates and talks: nothing here changes the
 * quote, so "Message vendor" never sits next to a Cancel.
 *
 * The phone stays withheld until the quote is accepted. That rule belongs to
 * the directory, and `PhoneRow` shows the note.
 */
export default function QuotationVendorCard({
  vendor,
  vendorId,
  vendorContact,
  isVendorContactLoading,
  onMessageVendor,
  isMessaging,
}: Props) {
  const name = vendor?.business_name ?? 'Vendor';
  const profile = vendor?.slug ? `/discover/vendors/${vendor.slug}` : null;

  return (
    <QuietPanel title="Vendor">
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0, mb: 1 }}>
        <Avatar
          src={vendor?.primary_image_url ?? undefined}
          alt=""
          variant="rounded"
          sx={{
            width: 40,
            height: 40,
            border: 1,
            borderColor: 'divider',
            bgcolor: vendor?.primary_image_url ? '#FFFFFF' : 'action.hover',
            color: 'text.primary',
            fontWeight: 700,
            '& img': { objectFit: 'contain', p: 0.25 },
          }}
        >
          {name.charAt(0)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body1" fontWeight={700} noWrap>
            {name}
          </Typography>
          {profile && (
            <Link
              component={RouterLink}
              to={profile}
              variant="body2"
              underline="hover"
              sx={{ fontWeight: 600 }}
            >
              View profile ›
            </Link>
          )}
        </Box>
      </Stack>

      <PhoneRow
        phone={vendorContact?.phone}
        visible={Boolean(vendorContact?.contact_visible)}
        unresolved={isVendorContactLoading || !vendorContact}
        withheldNote="Shared once you accept this quote"
      />

      <Stack spacing={1} sx={{ mt: 1.5 }}>
        <MessageVendorButton
          onClick={onMessageVendor}
          busy={isMessaging}
          disabled={!vendorId}
          fullWidth
        />
        <Button
          fullWidth
          variant="text"
          color="inherit"
          startIcon={<CompareArrowsIcon />}
          component={RouterLink}
          to="/quotations/compare"
          sx={{ justifyContent: 'center' }}
        >
          Compare with other quotes
        </Button>
      </Stack>
    </QuietPanel>
  );
}
