import { Avatar, Box, Stack, Typography } from '@sinnapi/ui';
import { ThreadComposer } from '@sinnapi/ui/messaging';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import { REPLY_PROMISE } from '../../schema/support';

type Props = {
  onSend: (body: string) => Promise<void>;
  prefill: { text: string; key: number } | null;
};

/**
 * The support chat before the client has ever written: the same shape as a
 * thread (header, body, message box) so nothing jumps when the first message
 * turns it into the real one, with a welcome where the history will be.
 *
 * Text only for this first message: attachments are staged under a
 * conversation's own storage folder, and the conversation does not exist until
 * Send. Files can be added from the second message on.
 */
export default function SupportFirstMessage({ onSend, prefill }: Props) {
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ pb: 1.5, borderBottom: 1, borderColor: 'divider' }}
      >
        <Avatar sx={{ bgcolor: 'info.main', color: 'info.contrastText', width: 40, height: 40 }}>
          <SupportAgentIcon />
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700} noWrap>
            Sinnapi support
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="p">
            {REPLY_PROMISE}
          </Typography>
        </Box>
      </Stack>

      <Stack
        alignItems="center"
        justifyContent="center"
        spacing={1.25}
        sx={{ flex: 1, minHeight: 0, py: 4, px: 2, textAlign: 'center', overflowY: 'auto' }}
      >
        <Typography variant="h6" component="h2">
          Hi! How can we help?
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380 }}>
          Ask us about a payment, a booking, a refund or your account. Pick a topic to get started,
          or just type your message below. The Sinnapi team will reply right here.
        </Typography>
      </Stack>

      <Box sx={{ pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <ThreadComposer
          onSend={(body) => onSend(body)}
          prefill={prefill}
          placeholder="Write your message…"
        />
      </Box>
    </Stack>
  );
}
