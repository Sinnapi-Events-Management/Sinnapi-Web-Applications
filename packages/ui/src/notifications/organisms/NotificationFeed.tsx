'use client';
import type { ReactNode } from 'react';
import { Stack, Box, Alert, Paper } from '@mui/material';
import { NotificationRow } from '../molecules/NotificationRow';
import { NotificationRowSkeleton } from '../molecules/NotificationRowSkeleton';
import { DayGroupHeader } from '../molecules/DayGroupHeader';
import { NewArrivalsPill } from '../molecules/NewArrivalsPill';
import { NotificationLoadMore } from '../molecules/NotificationLoadMore';
import { NotificationEmpty } from '../molecules/NotificationEmpty';
import { NotificationSelectionBar } from './NotificationSelectionBar';
import { getNotificationEmptyState } from '../schema/tabs';
import type { NotificationSelection } from '../hooks/useNotificationFeed';
import type {
  NotificationDayGroup,
  NotificationPaging,
  NotificationTab,
  NotificationTarget,
  NotificationTargetResolver,
  NotificationView,
} from '../types';

export type NotificationFeedProps = {
  groups: NotificationDayGroup[];
  isLoading: boolean;
  error: unknown;
  tab: NotificationTab;
  /** True when filters emptied the list, rather than the feed being empty. */
  isFiltered: boolean;
  paging: NotificationPaging;
  selection: NotificationSelection;
  /** Buffered realtime arrivals waiting to be folded in. */
  arrivals: { count: number; apply: () => void };
  /** The row open in the detail pane, if any. */
  activeId: string | null;
  onOpen: (notification: NotificationView) => void;
  onToggleRead: (notification: NotificationView) => void;
  onMarkRead: (ids: string[]) => void;
  onMarkUnread: (ids: string[]) => void;
  resolveTarget: NotificationTargetResolver;
  onOpenTarget: (target: NotificationTarget) => void;
  /** A read-state write is in flight; row and bulk actions are held. */
  busy?: boolean;
};

/**
 * The master column: the day-grouped feed and every state it can be in.
 *
 * Composition only — it owns nothing. Filters, selection, paging and the
 * arrivals buffer all arrive as props, which is what lets the client and vendor
 * portals render the same column while fetching through their own clients.
 *
 * Rows live in one framed surface split by hairlines (2026-12-20) — the same
 * flat list as the Messages inbox — with each day's sticky band inside the
 * frame, rather than a stack of separately bordered cards with gaps.
 *
 * The arrivals pill and the selection bar both sit above the list and both
 * stick, in that order: an arrival is news about the feed, a selection is a
 * pending action on it, and the action must never be scrolled out of reach
 * while its rows are still selected.
 */
export function NotificationFeed({
  groups,
  isLoading,
  error,
  tab,
  isFiltered,
  paging,
  selection,
  arrivals,
  activeId,
  onOpen,
  onToggleRead,
  onMarkRead,
  onMarkUnread,
  resolveTarget,
  onOpenTarget,
  busy,
}: NotificationFeedProps) {
  if (isLoading) {
    return (
      <ListFrame label="Loading notifications">
        {Array.from({ length: 6 }).map((_, i) => (
          <Box component="li" key={i} sx={ROW_LINE}>
            <NotificationRowSkeleton />
          </Box>
        ))}
      </ListFrame>
    );
  }

  if (error) {
    return (
      <Alert severity="error">
        {error instanceof Error ? error.message : 'Something went wrong loading notifications.'}
      </Alert>
    );
  }

  const empty = getNotificationEmptyState(tab, isFiltered);

  return (
    <Stack spacing={1.25}>
      <NewArrivalsPill count={arrivals.count} onApply={arrivals.apply} />

      <NotificationSelectionBar
        selection={selection}
        onMarkRead={onMarkRead}
        onMarkUnread={onMarkUnread}
        busy={busy}
      />

      {groups.length === 0 ? (
        // Load more stays available on an empty view: under a filter the
        // matches may simply live in pages that have not been fetched yet.
        <NotificationEmpty {...empty} filtered={isFiltered} />
      ) : (
        <ListFrame label="Notifications">
          {groups.map((group) => (
            <Box component="li" key={group.key} sx={GROUP_LINE}>
              <DayGroupHeader label={group.label} count={group.items.length} />
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {group.items.map((n) => (
                  <Box component="li" key={n.id} sx={ROW_LINE}>
                    <NotificationRow
                      notification={n}
                      active={n.id === activeId}
                      onOpen={onOpen}
                      selected={selection.isSelected(n.id)}
                      onToggleSelected={selection.toggle}
                      selectionActive={selection.active}
                      onToggleRead={onToggleRead}
                      target={resolveTarget(n)}
                      onOpenTarget={onOpenTarget}
                      busy={busy}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </ListFrame>
      )}

      <NotificationLoadMore paging={paging} />
    </Stack>
  );
}

/** Closes the previous day's last row; the first band sits on the frame's edge. */
const GROUP_LINE = {
  listStyle: 'none',
  '&:not(:first-of-type)': { borderTop: 1, borderColor: 'divider' },
} as const;

/** A hairline under every row but a group's last; the next band or the frame closes it. */
const ROW_LINE = {
  listStyle: 'none',
  borderBottom: 1,
  borderColor: 'divider',
  '&:last-of-type': { borderBottom: 0 },
} as const;

/**
 * The outlined surface holding the whole feed.
 *
 * `overflow: clip`, not `hidden`, rounds the corners: `hidden` makes the frame
 * a scroll container, and the sticky day bands would then stick to a box that
 * never scrolls instead of to the column that does.
 */
function ListFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'clip' }}>
      <Box component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {children}
      </Box>
    </Paper>
  );
}
