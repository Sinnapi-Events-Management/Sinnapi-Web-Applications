'use client';
import { useState } from 'react';
import {
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Switch,
} from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import NotificationsOffIcon from '@mui/icons-material/NotificationsOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import type { DesktopNotifications } from '../hooks/useDesktopNotifications';
import type { NotificationChime } from '../hooks/useNotificationChime';

export type NotificationSettingsMenuProps = {
  alerts?: DesktopNotifications;
  chime?: NotificationChime;
};

/**
 * The gear beside "Mark all read": desktop alerts and the arrival sound as two
 * switches (2026-12-20). They used to be two pills under the filters, a third
 * toolbar row between the reader and the feed for a setting changed once.
 *
 * Computers only, as the pills were (decided 2026-11-17): a desktop pop-up and
 * a chime mean little on a phone.
 *
 * Each switch fires from its own click, which matters twice over: the browser
 * only shows the permission prompt from a user gesture, and the chime's
 * `AudioContext` may only resume inside one. Renders nothing when the browser
 * supports neither.
 */
export function NotificationSettingsMenu({ alerts, chime }: NotificationSettingsMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const showAlerts = !!alerts?.supported;
  const showChime = !!chime?.supported;
  if (!showAlerts && !showChime) return null;

  const blocked = alerts?.permission === 'denied';

  return (
    <>
      <Tooltip title="Alert settings">
        <IconButton
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label="Notification alert settings"
          aria-haspopup="menu"
          aria-expanded={!!anchor}
          sx={{
            display: { xs: 'none', md: 'inline-flex' },
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <TuneIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 340, maxWidth: 'calc(100vw - 32px)' } } }}
        MenuListProps={{ subheader: <ListSubheader>While this portal is open</ListSubheader> }}
      >
        {showAlerts && alerts && (
          <MenuItem
            onClick={() => (alerts.enabled ? alerts.disable() : void alerts.enable())}
            disabled={blocked}
            role="menuitemcheckbox"
            aria-checked={alerts.enabled}
            sx={{ alignItems: 'flex-start', whiteSpace: 'normal', py: 1.25 }}
          >
            <ListItemIcon sx={{ mt: 0.5 }}>
              {blocked ? (
                <NotificationsOffIcon fontSize="small" />
              ) : (
                <NotificationsActiveIcon fontSize="small" />
              )}
            </ListItemIcon>
            <ListItemText
              primary="Desktop alerts"
              secondary={
                blocked
                  ? 'Blocked by your browser. Allow notifications for this site in its settings.'
                  : 'A pop-up when something arrives while this tab is in the background.'
              }
            />
            <Switch
              edge="end"
              size="small"
              color="secondary"
              checked={alerts.enabled}
              tabIndex={-1}
              inputProps={{ 'aria-hidden': true }}
              sx={{ ml: 1, pointerEvents: 'none' }}
            />
          </MenuItem>
        )}

        {showChime && chime && (
          <MenuItem
            onClick={() => (chime.enabled ? chime.disable() : void chime.enable())}
            role="menuitemcheckbox"
            aria-checked={chime.enabled}
            sx={{ alignItems: 'flex-start', whiteSpace: 'normal', py: 1.25 }}
          >
            <ListItemIcon sx={{ mt: 0.5 }}>
              <VolumeUpIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Sound" secondary="A short chime when a notification arrives." />
            <Switch
              edge="end"
              size="small"
              color="secondary"
              checked={chime.enabled}
              tabIndex={-1}
              inputProps={{ 'aria-hidden': true }}
              sx={{ ml: 1, pointerEvents: 'none' }}
            />
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
