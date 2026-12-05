import NextLink from 'next/link';
import { Box, Button, Stack, Typography } from '@sinnapi/ui/atoms';
import { charcoalSurface } from '@sinnapi/ui/tokens';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { CONTACT } from '@sinnapi/utils/constants';

/** Strip spaces / punctuation so the display number is a valid wa.me target. */
const WHATSAPP_URL = `https://wa.me/${CONTACT.whatsapp.replace(/[^\d]/g, '')}`;

export type FaqHelpAction = { href: string; label: string };

type FaqHelpCardProps = {
  /**
   * Primary action. Defaults to the contact page; the contact page itself
   * points it at its own form instead.
   */
  contact?: FaqHelpAction;
};

/**
 * "Still have questions?" card beside (desktop) or under (phone) the FAQ list,
 * so a reader who didn't find their answer has a next step right there. Makes
 * no reply-time promise.
 */
export default function FaqHelpCard({
  contact = { href: '/contact', label: 'Contact us' },
}: FaqHelpCardProps) {
  return (
    <Box
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: '12px',
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        '[data-mui-color-scheme="dark"] &': {
          bgcolor: charcoalSurface.raised,
          borderColor: charcoalSurface.border,
        },
      }}
    >
      <Typography variant="h6" component="p" sx={{ fontWeight: 600 }}>
        Still have questions?
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Can&rsquo;t find what you&rsquo;re looking for? Talk to the Sinnapi team.
      </Typography>
      <Stack
        // Side by side only on tablets, where the card spans the full width; the
        // desktop column is too narrow for two labels on one line.
        direction={{ xs: 'column', sm: 'row', md: 'column' }}
        spacing={1.25}
        sx={{ mt: 2.5 }}
      >
        <Button component={NextLink} href={contact.href} variant="contained" fullWidth>
          {contact.label}
        </Button>
        <Button
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<WhatsApp />}
          fullWidth
        >
          WhatsApp us
        </Button>
      </Stack>
    </Box>
  );
}
