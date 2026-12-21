import { Avatar, Box, Button, PhoneRow, Stack, Typography } from '@sinnapi/ui';
import { QuietPanel } from '@sinnapi/ui/router';
import PhoneIcon from '@mui/icons-material/Phone';
import type { DirectoryProfile } from '@/lib/types';
import MessageClientButton from '../molecules/MessageClientButton';

type Props = {
  client: DirectoryProfile | null;
  clientId: string | null;
  isClientLoading: boolean;
  onMessageClient: () => void;
  isMessaging: boolean;
};

/**
 * Who the quote is for and how to reach them, under the summary in the right
 * rail. Replaces the Client and Phone rows of the old details card and the
 * hero's Call button.
 *
 * Call is a plain `tel:` link, with no WhatsApp link: conversations stay on
 * Sinnapi (decided 2026-11-17). The number stays withheld until the client
 * accepts. That is the directory's rule, and `PhoneRow` shows the note.
 *
 * Navigation and talk only: nothing here changes the quote, so "Message client"
 * never sits beside Withdraw.
 */
export default function QuotationClientCard({
  client,
  clientId,
  isClientLoading,
  onMessageClient,
  isMessaging,
}: Props) {
  const name = client?.full_name ?? 'Client';
  const phone = client?.contact_visible ? client.phone : null;

  return (
    <QuietPanel title="Client">
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0, mb: 1 }}>
        <Avatar sx={{ width: 40, height: 40, fontWeight: 700 }}>{name.charAt(0)}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body1" fontWeight={700} noWrap>
            {name}
          </Typography>
        </Box>
      </Stack>

      <PhoneRow
        phone={client?.phone}
        visible={Boolean(client?.contact_visible)}
        unresolved={isClientLoading || !client}
        withheldNote="Shared once the client accepts this quote"
      />

      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {phone && (
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            startIcon={<PhoneIcon />}
            href={`tel:${phone.replace(/\s+/g, '')}`}
            sx={{ minHeight: 44 }}
          >
            Call {name.split(' ')[0]}
          </Button>
        )}
        <MessageClientButton
          onClick={onMessageClient}
          busy={isMessaging}
          disabled={!clientId}
          fullWidth
        />
      </Stack>
    </QuietPanel>
  );
}
