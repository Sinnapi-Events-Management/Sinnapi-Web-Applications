import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@sinnapi/ui';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import { FEATURES } from '@sinnapi/utils/constants';
import type { ReviewQueueRow } from '@sinnapi/ui/reviews';

type Props = {
  row: ReviewQueueRow;
  /** Opens (or reopens) the conversation with this vendor. */
  onMessage: () => void;
  isOpeningChat: boolean;
};

/**
 * The trips a client takes from a rating: back to the booking, to the
 * vendor's profile, or into a chat with them. Kept behind one ••• button so
 * the card face holds only the rating and the buttons that change it. The
 * accessible name includes the vendor, so a screen reader hears "Actions for
 * Malaika Moments Photography", not a list of identical "More" buttons.
 */
export default function ReviewCardMenu({ row, onMessage, isOpeningChat }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const go = (fn: () => void) => () => {
    setAnchor(null);
    fn();
  };

  return (
    <>
      <IconButton
        size="small"
        aria-label={`Actions for ${row.vendor_name ?? 'this vendor'}`}
        aria-haspopup="menu"
        aria-expanded={anchor ? 'true' : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ color: 'text.secondary', width: 36, height: 36 }}
      >
        {isOpeningChat ? <CircularProgress size={16} /> : <MoreHorizRounded fontSize="small" />}
      </IconButton>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 210, borderRadius: 2 } } }}
      >
        <MenuItem onClick={go(() => navigate(`/bookings/${row.booking_id}`))}>
          <ListItemIcon>
            <ReceiptLongOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>View booking</ListItemText>
        </MenuItem>
        {row.vendor_slug && (
          <MenuItem onClick={go(() => navigate(`/discover/vendors/${row.vendor_slug}`))}>
            <ListItemIcon>
              <StorefrontOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText>View vendor</ListItemText>
          </MenuItem>
        )}
        {FEATURES.clientVendorMessaging && (
          <MenuItem onClick={go(onMessage)} disabled={isOpeningChat}>
            <ListItemIcon>
              <ChatBubbleOutlineRounded fontSize="small" />
            </ListItemIcon>
            <ListItemText>Message vendor</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
