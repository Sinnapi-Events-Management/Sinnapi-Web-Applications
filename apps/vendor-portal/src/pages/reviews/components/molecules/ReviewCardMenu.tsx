import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CircularProgress,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@sinnapi/ui';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import { FEATURES } from '@sinnapi/utils/constants';
import type { ReviewRow } from '../../schema';

type Props = {
  row: ReviewRow;
  onMessage: () => void;
  isOpeningChat: boolean;
  /** Opens the report dialog. */
  onReport: () => void;
};

/**
 * The trips a vendor takes from a review: to the booking it was left on, or
 * into a chat with the client (where messaging is switched on), and Report
 * review (2026-12-20), which sends it to Sinnapi's moderators and reads
 * "Reported" while that report is open. One •••
 * button, named for the client, so a screen reader hears "Actions for John K."
 * rather than a list of identical "More" buttons. Renders nothing when there
 * is nowhere to go.
 */
export default function ReviewCardMenu({ row, onMessage, isOpeningChat, onReport }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const canMessage = FEATURES.clientVendorMessaging && Boolean(row.clientId);
  // A review already off the profile has nothing left to report.
  const canReport = row.isPublic;
  if (!row.bookingId && !canMessage && !canReport) return null;

  const go = (fn: () => void) => () => {
    setAnchor(null);
    fn();
  };

  return (
    <>
      <IconButton
        size="small"
        aria-label={`Actions for ${row.reviewer}`}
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
        slotProps={{ paper: { sx: { minWidth: 200, borderRadius: 2 } } }}
      >
        {row.bookingId && (
          <MenuItem onClick={go(() => navigate(`/bookings/${row.bookingId}`))}>
            <ListItemIcon>
              <ReceiptLongOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText>View booking</ListItemText>
          </MenuItem>
        )}
        {canMessage && (
          <MenuItem onClick={go(onMessage)} disabled={isOpeningChat}>
            <ListItemIcon>
              <ChatBubbleOutlineRounded fontSize="small" />
            </ListItemIcon>
            <ListItemText>Message client</ListItemText>
          </MenuItem>
        )}
        {canReport && (row.bookingId || canMessage) && <Divider />}
        {canReport && (
          <MenuItem onClick={go(onReport)} disabled={row.reportedOpen}>
            <ListItemIcon>
              <FlagOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={row.reportedOpen ? 'Reported' : 'Report review'}
              secondary={row.reportedOpen ? 'Sinnapi is checking it' : undefined}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
