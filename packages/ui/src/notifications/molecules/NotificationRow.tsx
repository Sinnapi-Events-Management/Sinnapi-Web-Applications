'use client';
import {
  Box,
  Stack,
  Typography,
  Chip,
  Checkbox,
  ButtonBase,
  IconButton,
  Tooltip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import DoneIcon from '@mui/icons-material/Done';
import MarkEmailUnreadIcon from '@mui/icons-material/MarkEmailUnread';
import LaunchIcon from '@mui/icons-material/Launch';
import { formatRelativeTime } from '../../messaging/format';
import { NotificationIcon } from './NotificationIcon';
import { NotificationRowMenu } from './NotificationRowMenu';
import type { NotificationTarget, NotificationView } from '../types';

export type NotificationRowProps = {
  notification: NotificationView;
  /** The row currently open in the detail pane. */
  active: boolean;
  onOpen: (notification: NotificationView) => void;
  selected: boolean;
  onToggleSelected: (id: string) => void;
  /** True once any row is selected — checkboxes stay visible in that mode. */
  selectionActive: boolean;
  onToggleRead: (notification: NotificationView) => void;
  /** Where the record lives, when the host portal surfaces one. */
  target: NotificationTarget | null;
  onOpenTarget: (target: NotificationTarget) => void;
  /** A read-state write is in flight; the read toggle holds. */
  busy?: boolean;
};

/** Devices with a real pointer get hover affordances; touch gets the ⋮ menu. */
const HOVER = '@media (hover: hover) and (pointer: fine)';
const TOUCH = '@media (hover: none), (pointer: coarse)';

const CLAMP_2 = {
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  wordBreak: 'break-word',
} as const;

/**
 * One line of the feed, drawn flat inside the framed list (2026-12-20): the
 * hairline between rows comes from the list, not from a border on the row.
 *
 * Unread is said once, three quiet ways that agree — a gold dot in the left
 * gutter, a bold headline and a faint gold wash — rather than the old rail +
 * filled chip + trailing dot, which made every unread row shout. The dot and
 * the weight carry it without colour, so it survives colour blindness.
 *
 * The open row is a neutral selected fill with a gold inset edge; teal stays
 * reserved for wayfinding.
 *
 * Actions: on a desktop pointer the most-used two (read toggle, open record)
 * float in at the top-right on hover or keyboard focus, Slack-style, over the
 * timestamp. Touch devices have no hover, so they keep the ⋮ menu instead.
 *
 * Selection: on desktop the domain icon turns into a checkbox on hover, so the
 * checkbox costs no width. On touch the checkbox appears only once selection
 * mode is on, as before — tapping the icon still opens the row.
 *
 * The checkbox, the body button and the actions are siblings, never nested:
 * a checkbox inside a button is invalid HTML and unreachable by keyboard.
 */
export function NotificationRow({
  notification,
  active,
  onOpen,
  selected,
  onToggleSelected,
  selectionActive,
  onToggleRead,
  target,
  onOpenTarget,
  busy,
}: NotificationRowProps) {
  const { unread, domain } = notification;
  const selecting = selectionActive || selected;
  const time = formatRelativeTime(notification.createdAt) || '—';

  return (
    <Box
      sx={(t) => ({
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        gap: { xs: 0.5, sm: 0.75 },
        pl: 0.75,
        pr: { xs: 0.5, sm: 1 },
        py: 0.5,
        bgcolor: active
          ? 'action.selected'
          : unread
            ? alpha(t.palette.secondary.main, t.palette.mode === 'dark' ? 0.06 : 0.045)
            : 'transparent',
        boxShadow: active ? `inset 3px 0 0 ${t.palette.secondary.main}` : 'none',
        transition: 'background-color 120ms ease',
        [HOVER]: {
          '&:hover': { bgcolor: active ? 'action.selected' : 'action.hover' },
          '&:hover .nr-actions, &:focus-within .nr-actions': {
            opacity: 1,
            pointerEvents: 'auto',
          },
          '&:hover .nr-time, &:focus-within .nr-time': { visibility: 'hidden' },
          '&:hover .nr-check, &:focus-within .nr-check': { opacity: 1 },
          '&:hover .nr-icon, &:focus-within .nr-icon': { opacity: 0 },
        },
      })}
    >
      {/* Unread gutter — space always reserved so read and unread rows align. */}
      <Box sx={{ width: 8, flexShrink: 0, alignSelf: 'stretch', display: 'flex', pt: 3.25 }}>
        {unread && (
          <Box
            role="img"
            aria-label="Unread"
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: 'secondary.main',
            }}
          />
        )}
      </Box>

      {/* Icon ⇄ checkbox slot. */}
      <Box sx={{ position: 'relative', width: 40, height: 40, flexShrink: 0, mt: 1.25 }}>
        <Box
          className="nr-icon"
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            transition: 'opacity 120ms ease',
            opacity: selecting ? 0 : 1,
          }}
        >
          <NotificationIcon domain={domain} />
        </Box>
        <Box
          className="nr-check"
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'opacity 120ms ease',
            opacity: selecting ? 1 : 0,
            [TOUCH]: { display: selecting ? 'flex' : 'none' },
          }}
        >
          <Checkbox
            size="small"
            checked={selected}
            onChange={() => onToggleSelected(notification.id)}
            inputProps={{ 'aria-label': `Select notification: ${notification.headline}` }}
          />
        </Box>
      </Box>

      <ButtonBase
        onClick={() => onOpen(notification)}
        aria-label={`Open notification: ${notification.headline}`}
        aria-current={active ? 'true' : undefined}
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'block',
          textAlign: 'left',
          borderRadius: 1.5,
          px: 0.75,
          py: 1,
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          {/* Up to two lines: one truncated line read "New quote re…". */}
          <Typography
            variant="subtitle2"
            color="text.primary"
            sx={{
              flex: 1,
              minWidth: 0,
              fontWeight: unread ? 700 : 500,
              lineHeight: 1.35,
              ...CLAMP_2,
            }}
          >
            {notification.headline}
          </Typography>
          <Typography
            className="nr-time"
            variant="caption"
            color={unread ? 'text.primary' : 'text.secondary'}
            sx={{ whiteSpace: 'nowrap', fontWeight: unread ? 600 : 400, pt: 0.25 }}
          >
            {time}
          </Typography>
        </Stack>

        <Typography
          variant="body2"
          color={notification.body ? 'text.secondary' : 'text.disabled'}
          sx={{
            mt: 0.25,
            lineHeight: 1.45,
            fontStyle: notification.body ? 'normal' : 'italic',
            ...CLAMP_2,
          }}
        >
          {notification.body ?? 'No further detail'}
        </Typography>

        <Chip
          size="small"
          label={domain.label}
          color={domain.accent}
          variant="outlined"
          sx={{ mt: 0.75, height: 20, fontSize: 11, '& .MuiChip-label': { px: 0.75 } }}
        />
      </ButtonBase>

      {/* Desktop: floating quick actions over the timestamp. */}
      <Stack
        className="nr-actions"
        direction="row"
        spacing={0.25}
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          p: 0.25,
          borderRadius: 2,
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          boxShadow: 2,
          opacity: 0,
          pointerEvents: 'none',
          transition: 'opacity 120ms ease',
          [TOUCH]: { display: 'none' },
        }}
      >
        <Tooltip title={unread ? 'Mark as read' : 'Mark as unread'}>
          <span>
            <IconButton
              size="small"
              disabled={busy}
              onClick={() => onToggleRead(notification)}
              aria-label={`${unread ? 'Mark as read' : 'Mark as unread'}: ${notification.headline}`}
            >
              {unread ? <DoneIcon fontSize="small" /> : <MarkEmailUnreadIcon fontSize="small" />}
            </IconButton>
          </span>
        </Tooltip>
        {target && (
          <Tooltip title={target.label}>
            <IconButton
              size="small"
              onClick={() => onOpenTarget(target)}
              aria-label={`${target.label}: ${notification.headline}`}
            >
              <LaunchIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {/* Touch: the ⋮ menu, always visible. */}
      <Box sx={{ pt: 1, display: 'none', [TOUCH]: { display: 'block' } }}>
        <NotificationRowMenu
          unread={unread}
          rowLabel={notification.headline}
          onToggleRead={() => onToggleRead(notification)}
          onOpenTarget={target ? () => onOpenTarget(target) : undefined}
          targetLabel={target?.label}
          disabled={busy}
        />
      </Box>
    </Box>
  );
}
