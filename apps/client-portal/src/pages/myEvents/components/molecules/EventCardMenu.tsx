import { useState } from 'react';
import { Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem } from '@sinnapi/ui';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import LockOpenOutlined from '@mui/icons-material/LockOpenOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import { useNavigate } from 'react-router-dom';
import type { MyEventModel } from '@/lib/types';
import type { EventCardActions } from '../../hooks/useMyEvents';
import { isClosedStatus } from '../../schema';

type Props = { event: MyEventModel; actions: EventCardActions };

/**
 * Everything a client can do to an event, behind one ••• button on the
 * cover. Payment terms moved here from the card face (user's choice): it is
 * set once per event, so it does not need to compete with the title.
 *
 * White round plate so it reads on any photo; a real `<button>` with an
 * accessible name that includes the event, so a screen reader hears "Actions
 * for End of year party", not twenty identical "More".
 */
export default function EventCardMenu({ event, actions }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const closed = isClosedStatus(event.status);
  const run = (fn: () => void) => () => {
    setAnchor(null);
    fn();
  };

  return (
    <>
      <IconButton
        size="small"
        aria-label={`Actions for ${event.title}`}
        aria-haspopup="menu"
        aria-expanded={anchor ? 'true' : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          width: 32,
          height: 32,
          bgcolor: 'rgba(255,255,255,.94)',
          color: '#1A1320',
          boxShadow: '0 2px 8px -2px rgba(16, 24, 40, .25)',
          '&:hover': { bgcolor: '#FFFFFF' },
        }}
      >
        <MoreHorizRounded fontSize="small" />
      </IconButton>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 220, borderRadius: 2 } } }}
      >
        <MenuItem onClick={run(() => navigate(`/my-events/${event.id}`))}>
          <ListItemIcon>
            <OpenInNewRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open planner</ListItemText>
        </MenuItem>
        <MenuItem onClick={run(() => actions.onEdit(event))}>
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit details</ListItemText>
        </MenuItem>
        <MenuItem onClick={run(() => actions.onPaymentTerms(event))}>
          <ListItemIcon>
            <PaymentsOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Budget & payment terms</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={run(() => actions.onToggleClosed(event))}>
          <ListItemIcon>
            {closed ? <LockOpenOutlined fontSize="small" /> : <LockOutlined fontSize="small" />}
          </ListItemIcon>
          <ListItemText
            primary={closed ? 'Reopen event' : 'Close event'}
            secondary={closed ? 'Vendors can see it again' : 'Vendors stop seeing it'}
            secondaryTypographyProps={{ variant: 'caption' }}
          />
        </MenuItem>
        <MenuItem onClick={run(() => actions.onDelete(event))} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete event</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
