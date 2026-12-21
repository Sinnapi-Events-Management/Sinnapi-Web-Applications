import { Alert, Box, Paper, Stack } from '@sinnapi/ui';
import { ThreadSkeleton } from '@sinnapi/ui/messaging';
import ConversationThread from '@/components/messaging/ConversationThread';
import { useSupportChat } from '../../hooks/useSupportChat';
import SupportHelpPanel from '../molecules/SupportHelpPanel';
import SupportFirstMessage from './SupportFirstMessage';

/**
 * The client's chat with Sinnapi, open the moment the page loads (user's
 * choice, 2026-12-20; Intercom's "skip the home screen" and WhatsApp
 * Business's one chat per business). No list, tabs or "select a
 * conversation" pane: there is only ever this one thread.
 *
 * From `md`: the chat on the left at the height of the window (its message
 * box pinned), the help rail on the right. Below `md`: a compact help card
 * first, then the chat.
 */
export default function SupportView() {
  const chat = useSupportChat();

  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 2, md: 2.5 },
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'minmax(0, 1fr) 300px',
          lg: 'minmax(0, 1fr) 340px',
        },
        alignItems: 'start',
      }}
    >
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <SupportHelpPanel variant="compact" onPickTopic={chat.pickTopic} />
      </Box>

      <Paper
        variant="outlined"
        component="section"
        aria-label="Chat with Sinnapi support"
        sx={{
          borderRadius: 3,
          p: { xs: 1.5, sm: 2.5 },
          display: 'flex',
          flexDirection: 'column',
          // Fixed height so the history scrolls inside and the message box
          // stays in view; `dvh` follows the phone's browser bars.
          height: { xs: 'calc(100dvh - 140px)', md: 'calc(100vh - 200px)' },
          minHeight: 440,
        }}
      >
        {chat.error ? (
          <Alert severity="error">
            {chat.error instanceof Error
              ? chat.error.message
              : 'We could not load your support chat. Please refresh the page.'}
          </Alert>
        ) : chat.isLoading ? (
          <ThreadSkeleton />
        ) : chat.support ? (
          <ConversationThread
            conversation={chat.support}
            composerPrefill={chat.prefill}
            emptyHint="Say hello and tell us what you need help with."
          />
        ) : (
          <SupportFirstMessage onSend={chat.sendFirst} prefill={chat.prefill} />
        )}
      </Paper>

      <Stack sx={{ display: { xs: 'none', md: 'flex' }, position: 'sticky', top: 16 }}>
        <SupportHelpPanel variant="rail" onPickTopic={chat.pickTopic} />
      </Stack>
    </Box>
  );
}
