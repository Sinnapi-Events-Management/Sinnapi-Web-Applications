import { Alert, Button, Stack } from '@sinnapi/ui';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import MessageVendorButton from '@/components/vendor/MessageVendorButton';

type Props = {
  vendorId: string | null;
  vendorName: string;
  /** The phone printed on the document's own header, so showing it discloses nothing new. */
  phone?: string | null;
  onDownload: () => void;
  isDownloading: boolean;
  downloadError: string | null;
};

/**
 * Download PDF, Call and Message — the secondary actions under an invoice or
 * receipt summary. "Message" uses the shared find-or-create button (it opens
 * this vendor's own thread). It hides itself while client–vendor messaging is
 * switched off; the old link went to an empty inbox.
 */
export default function DocumentContactActions({
  vendorId,
  vendorName,
  phone,
  onDownload,
  isDownloading,
  downloadError,
}: Props) {
  const tel = phone?.replace(/[^\d+]/g, '');
  return (
    <Stack spacing={1}>
      <Button
        variant="outlined"
        onClick={onDownload}
        disabled={isDownloading}
        startIcon={<DownloadRoundedIcon />}
        fullWidth
      >
        {isDownloading ? 'Preparing PDF…' : 'Download PDF'}
      </Button>
      {downloadError && <Alert severity="error">{downloadError}</Alert>}
      {tel && (
        <Button
          variant="outlined"
          color="inherit"
          href={`tel:${tel}`}
          startIcon={<PhoneRoundedIcon />}
          fullWidth
          aria-label={`Call ${vendorName}`}
        >
          Call {phone}
        </Button>
      )}
      <MessageVendorButton vendorId={vendorId} />
    </Stack>
  );
}
