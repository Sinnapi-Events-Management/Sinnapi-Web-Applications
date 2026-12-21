import type { ReactNode } from 'react';
import { Box, Chip, IconButton, Link, Paper, Stack, Tooltip, Typography } from '@sinnapi/ui';
import ScheduleIcon from '@mui/icons-material/ScheduleOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CallIcon from '@mui/icons-material/CallOutlined';
import MailIcon from '@mui/icons-material/MailOutlineOutlined';
import HelpIcon from '@mui/icons-material/HelpOutlineOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {
  REPLY_PROMISE,
  SUPPORT_CONTACTS,
  SUPPORT_TOPICS,
  type SupportContact,
  type SupportTopic,
} from '../../schema/support';

type Props = {
  onPickTopic: (topic: SupportTopic) => void;
  /** `rail` beside the chat from `md`; `compact` above it on phones and tablets. */
  variant: 'rail' | 'compact';
};

const ICONS: Record<SupportContact['key'], ReactNode> = {
  whatsapp: <WhatsAppIcon fontSize="small" />,
  call: <CallIcon fontSize="small" />,
  email: <MailIcon fontSize="small" />,
  faq: <HelpIcon fontSize="small" />,
};

/**
 * Everything around the support chat that helps before (or instead of)
 * typing (user's choices, 2026-12-20): when to expect a reply, quick topics
 * that start the message, and the other ways to reach Sinnapi.
 *
 * Two shapes from one list of data. Beside the chat it is a quiet rail with
 * each contact on its own line. On a phone it shrinks to one card: the
 * promise, topics in a row that scrolls sideways, and the contacts as four
 * round buttons, so the chat still starts high on the screen.
 */
export default function SupportHelpPanel({ onPickTopic, variant }: Props) {
  const topics = (
    <Stack
      direction="row"
      gap={0.75}
      role="group"
      aria-label="Start your message with a topic"
      sx={
        variant === 'compact'
          ? { overflowX: 'auto', flexWrap: 'nowrap', pb: 0.25, mx: -0.25, px: 0.25 }
          : { flexWrap: 'wrap' }
      }
    >
      {SUPPORT_TOPICS.map((t) => (
        <Chip
          key={t.key}
          label={t.label}
          variant="outlined"
          clickable
          onClick={() => onPickTopic(t)}
          sx={{ flexShrink: 0, fontWeight: 600 }}
        />
      ))}
    </Stack>
  );

  if (variant === 'compact') {
    return (
      <Paper variant="outlined" sx={{ borderRadius: 3, p: 1.5 }}>
        <Stack spacing={1.25}>
          <ReplyPromise />
          {topics}
          <Stack direction="row" spacing={1} aria-label="Other ways to reach Sinnapi">
            {SUPPORT_CONTACTS.map((c) => (
              <Tooltip key={c.key} title={`${c.label}: ${c.detail}`}>
                <IconButton
                  component="a"
                  href={c.href}
                  {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  aria-label={`${c.label}, ${c.detail}`}
                  sx={{ border: 1, borderColor: 'divider', color: 'text.secondary' }}
                >
                  {ICONS[c.key]}
                </IconButton>
              </Tooltip>
            ))}
          </Stack>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper
      variant="outlined"
      component="aside"
      aria-label="Help with Sinnapi support"
      sx={{ borderRadius: 3, p: 2.5 }}
    >
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            How can we help?
          </Typography>
          <Box sx={{ mt: 0.75 }}>
            <ReplyPromise />
          </Box>
        </Box>

        <Box>
          <SectionLabel>Start with a topic</SectionLabel>
          {topics}
        </Box>

        <Box>
          <SectionLabel>Other ways to reach us</SectionLabel>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {SUPPORT_CONTACTS.map((c) => (
              <Box
                component="li"
                key={c.key}
                sx={{
                  borderBottom: 1,
                  borderColor: 'divider',
                  '&:last-of-type': { borderBottom: 0 },
                }}
              >
                <Link
                  href={c.href}
                  underline="none"
                  color="inherit"
                  {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    py: 1.25,
                    borderRadius: 1,
                    '&:hover .label': { color: 'secondary.main' },
                  }}
                >
                  <Box
                    sx={{
                      display: 'grid',
                      placeItems: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: 1.5,
                      bgcolor: 'action.hover',
                      color: 'text.secondary',
                      flexShrink: 0,
                    }}
                  >
                    {ICONS[c.key]}
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography className="label" variant="body2" fontWeight={600}>
                      {c.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', overflowWrap: 'anywhere' }}
                    >
                      {c.detail}
                    </Typography>
                  </Box>
                  {c.external && (
                    <OpenInNewIcon sx={{ fontSize: 16, color: 'text.disabled' }} aria-hidden />
                  )}
                </Link>
              </Box>
            ))}
          </Box>
        </Box>
      </Stack>
    </Paper>
  );
}

function ReplyPromise() {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      <ScheduleIcon sx={{ fontSize: 18, color: 'success.main' }} aria-hidden />
      <Typography variant="body2" color="text.secondary">
        {REPLY_PROMISE}
      </Typography>
    </Stack>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="overline"
      component="h3"
      color="text.secondary"
      sx={{ display: 'block', fontWeight: 700, letterSpacing: 0.8, lineHeight: 1.5, mb: 1 }}
    >
      {children}
    </Typography>
  );
}
