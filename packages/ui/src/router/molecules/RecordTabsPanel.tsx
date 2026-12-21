import { useMemo, type ReactNode } from 'react';
import { Box } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import { DetailTabPanel, DetailTabs } from '../../molecules/DetailTabs';
import { QuietPanel } from './QuietPanel';

export type RecordTab = 'history' | 'messages';

export type RecordTabsPanelProps = {
  /** Scroll target, so a "Message …" button elsewhere can bring it into view. */
  id: string;
  /** Prefix for tab/panel ids, unique on the page. */
  idPrefix: string;
  tab: RecordTab;
  onTabChange: (next: RecordTab) => void;
  /** Unread messages, badged on the Messages tab. */
  unreadCount?: number;
  /** The status trail. */
  history: ReactNode;
  /** The conversation; omit (messaging switched off) to show History alone. */
  messages?: ReactNode;
};

/**
 * The record at the end of a detail page: how it got here and, when messaging
 * is on, the conversation. Both portals' quotation pages use it (2026-12-20).
 *
 * With no `messages` there is nothing to switch between, so the panel is just
 * "History", with no one-tab bar. Each portal supplies its own trail and thread,
 * because they read different hooks. The frame is shared so the two sides
 * cannot drift apart.
 *
 * Inside a white card the tab bar must not paint the page canvas or keep the
 * `mb: 3` it uses as a page-level bar, so both are overridden here.
 */
export function RecordTabsPanel({
  id,
  idPrefix,
  tab,
  onTabChange,
  unreadCount = 0,
  history,
  messages,
}: RecordTabsPanelProps) {
  const items = useMemo(
    () => [
      { value: 'history' as const, label: 'History', icon: <TimelineIcon fontSize="small" /> },
      {
        value: 'messages' as const,
        label: 'Messages',
        icon: <ForumOutlinedIcon fontSize="small" />,
        // Badged even on the active tab: the count clears when the thread is
        // scrolled to the bottom, not when the tab is picked.
        badge: unreadCount,
      },
    ],
    [unreadCount],
  );

  if (messages === undefined) {
    return (
      <QuietPanel id={id} title="History">
        {history}
      </QuietPanel>
    );
  }

  return (
    <QuietPanel id={id} title="Activity" flush>
      <Box sx={{ px: 2 }}>
        <DetailTabs
          items={items}
          value={tab}
          onChange={onTabChange}
          idPrefix={idPrefix}
          ariaLabel="Activity"
          sticky={false}
          sx={{ mb: 0, bgcolor: 'transparent' }}
        />
      </Box>
      <Box sx={{ p: 2 }}>
        <DetailTabPanel value="history" active={tab} idPrefix={idPrefix}>
          {history}
        </DetailTabPanel>
        <DetailTabPanel value="messages" active={tab} idPrefix={idPrefix}>
          {messages}
        </DetailTabPanel>
      </Box>
    </QuietPanel>
  );
}
