'use client';
import { Stack, Box, Typography } from '@mui/material';
import { SearchField } from '../../molecules/SearchField';
import { DomainFilterChips } from '../molecules/DomainFilterChips';
import { DesktopAlertsToggle } from '../molecules/DesktopAlertsToggle';
import { NotificationChimeToggle } from '../molecules/NotificationChimeToggle';
import type {
  NotificationDomainFilter,
  NotificationSearchState,
} from '../hooks/useNotificationFeed';
import type { DesktopNotifications } from '../hooks/useDesktopNotifications';
import type { NotificationChime } from '../hooks/useNotificationChime';

export type NotificationsToolbarProps = {
  search: NotificationSearchState;
  domainFilter: NotificationDomainFilter;
  /** Domain keys present in the loaded feed. */
  availableDomains: Set<string>;
  /** Rows currently visible, after tab + domain + search. */
  resultCount: number;
  /** Rows loaded so far and the server total — drives "25 of 27 loaded". */
  loaded?: number;
  total?: number;
  /**
   * @deprecated Moved to `NotificationSettingsMenu` beside "Mark all read"
   * (2026-12-20). Still rendered here when passed, for any caller not yet moved.
   */
  alerts?: DesktopNotifications;
  /** @deprecated See `alerts`. */
  chime?: NotificationChime;
};

/**
 * What the count beside the chips should say, or nothing.
 *
 * "25 shown" next to an "All 27" tab read as a bug (2026-12-20). The number
 * that matters depends on why the list is short: a filter → how many match;
 * paging → how much of the feed is in hand. With neither, the tab already says it.
 */
function countLabel(resultCount: number, isFiltered?: boolean, loaded?: number, total?: number) {
  if (isFiltered) return `${resultCount} ${resultCount === 1 ? 'match' : 'matches'}`;
  if (loaded !== undefined && total !== undefined && loaded < total) {
    return `${loaded} of ${total} loaded`;
  }
  return null;
}

/**
 * Search and the type chips — two rows, then the feed.
 * Presentational: every piece of filter state is owned by the caller's hook.
 */
export function NotificationsToolbar({
  search,
  domainFilter,
  availableDomains,
  resultCount,
  loaded,
  total,
  alerts,
  chime,
}: NotificationsToolbarProps) {
  // Search or chips only — the tab has its own count badge.
  const narrowed = search.input.trim().length > 0 || domainFilter.selected.length > 0;
  const count = countLabel(resultCount, narrowed, loaded, total);

  return (
    <Stack spacing={1.25}>
      <SearchField
        value={search.input}
        onChange={search.setInput}
        onClear={search.clear}
        placeholder="Search notifications…"
        ariaLabel="Search notifications"
        size="small"
      />
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <DomainFilterChips filter={domainFilter} available={availableDomains} />
        </Box>
        {count && (
          <Typography
            variant="caption"
            color="text.secondary"
            role="status"
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            {count}
          </Typography>
        )}
      </Stack>
      {(alerts || chime) && (
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ flexWrap: 'wrap', rowGap: 0.75, display: { xs: 'none', md: 'flex' } }}
        >
          {alerts && <DesktopAlertsToggle alerts={alerts} />}
          {chime && <NotificationChimeToggle chime={chime} />}
        </Stack>
      )}
    </Stack>
  );
}
