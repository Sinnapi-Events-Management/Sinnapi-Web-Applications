'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Box, Button, Fab, IconButton, Typography } from '@sinnapi/ui/atoms';
import WhatsApp from '@mui/icons-material/WhatsApp';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { brand, withAlpha } from '@sinnapi/ui/tokens';
import { CONTACT } from '@sinnapi/utils/constants';
import { SITE } from '@/lib/config/site';
import { STICKY_CTA_HEIGHT, STICKY_CTA_OPEN } from '@/lib/stickyCta';

// Default greeting pre-filled into the chat — edit to taste.
const GREETING = `Hi ${SITE.name}, I'd like to know more about your event services.`;

// Strip spaces / punctuation so the display string becomes a valid wa.me target.
const waNumber = CONTACT.whatsapp.replace(/[^\d]/g, '');
const WHATSAPP_URL = `https://wa.me/${waNumber}?text=${encodeURIComponent(GREETING)}`;

/** The prompt card appears once per visit, after this long. */
const PROMPT_DELAY_MS = 20_000;
const PROMPT_KEY = 'sinnapi-wa-prompt';
/** Where the card would interrupt a task. */
const QUIET_PREFIXES = ['/sign-in', '/sign-up', '/apply/register', '/contact'];

const BOTTOM = { xs: 'calc(16px + var(--floating-bottom, 0px))', md: '24px' };

/**
 * Floating WhatsApp button, bottom-right on every public page, plus a one-time
 * "Planning an event?" card that rises from it after 20s (LAI's chat card).
 * The card is dismissible, never returns in the same visit, and stays off
 * form/auth pages. Both step up out of the way of a page's fixed mobile action
 * bar via the `<body>` attribute contract in `@/lib/stickyCta`, and above any
 * bottom UI that sets `--floating-bottom`.
 */
export default function WhatsAppFab() {
  const pathname = usePathname();
  const quiet = QUIET_PREFIXES.some((p) => pathname?.startsWith(p));
  const [prompt, setPrompt] = useState(false);

  useEffect(() => {
    if (quiet) {
      setPrompt(false);
      return undefined;
    }
    let seen = false;
    try {
      seen = sessionStorage.getItem(PROMPT_KEY) === '1';
    } catch {
      /* storage blocked: show it, it's harmless */
    }
    if (seen) return undefined;
    const t = setTimeout(() => {
      setPrompt(true);
      try {
        sessionStorage.setItem(PROMPT_KEY, '1');
      } catch {
        /* best effort */
      }
    }, PROMPT_DELAY_MS);
    return () => clearTimeout(t);
  }, [quiet]);

  return (
    <>
      <Box
        role="dialog"
        aria-label="Chat with Sinnapi on WhatsApp"
        aria-hidden={!prompt}
        sx={{
          position: 'fixed',
          zIndex: (t) => t.zIndex.fab,
          right: { xs: 16, md: 24 },
          bottom: { xs: 'calc(84px + var(--floating-bottom, 0px))', md: '96px' },
          width: 300,
          maxWidth: 'calc(100vw - 32px)',
          p: 2,
          pr: 1,
          borderRadius: '20px',
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          boxShadow: '0 18px 40px rgba(20, 16, 24, 0.2)',
          transformOrigin: 'bottom right',
          transform: prompt ? 'none' : 'translateY(12px) scale(0.96)',
          opacity: prompt ? 1 : 0,
          visibility: prompt ? 'visible' : 'hidden',
          transition: prompt
            ? 'transform .45s cubic-bezier(.16,1,.3,1), opacity .3s ease, visibility 0s'
            : 'transform .25s ease-in, opacity .2s ease, visibility 0s linear .25s',
          [STICKY_CTA_OPEN]: { display: 'none' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>
              Planning an event?
            </Typography>
            <Typography sx={{ mt: 0.5, fontSize: 15, color: 'text.secondary', lineHeight: 1.35 }}>
              Our team can help you find the right vendors — just message us.
            </Typography>
          </Box>
          <IconButton
            size="small"
            aria-label="Close"
            onClick={() => setPrompt(false)}
            tabIndex={prompt ? 0 : -1}
            sx={{ color: 'text.secondary', mt: -0.5 }}
          >
            <CloseRounded fontSize="small" />
          </IconButton>
        </Box>
        <Button
          component="a"
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setPrompt(false)}
          tabIndex={prompt ? 0 : -1}
          startIcon={<WhatsApp />}
          variant="contained"
          sx={{
            mt: 1.5,
            mr: 1,
            width: 'calc(100% - 8px)',
            bgcolor: brand.whatsapp.main,
            color: 'common.white',
            '&:hover': { bgcolor: brand.whatsapp.dark },
          }}
        >
          Chat on WhatsApp
        </Button>
      </Box>

      <Fab
        component="a"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        title="Chat with us on WhatsApp"
        sx={{
          position: 'fixed',
          bottom: BOTTOM,
          right: { xs: 16, md: 24 },
          zIndex: (theme) => theme.zIndex.fab,
          bgcolor: brand.whatsapp.main,
          color: 'common.white',
          boxShadow: `0 6px 20px ${withAlpha(brand.whatsapp.main, 0.45)}`,
          transition:
            'transform .2s ease, bottom .24s ease, box-shadow .2s ease, background-color .2s ease',
          // `bottom` rather than a translate, so the lift survives the hover
          // `scale` below instead of being overwritten by it.
          [STICKY_CTA_OPEN]: { bottom: STICKY_CTA_HEIGHT + 16 },
          '&:hover': {
            bgcolor: brand.whatsapp.dark,
            transform: 'scale(1.06)',
            boxShadow: `0 8px 26px ${withAlpha(brand.whatsapp.main, 0.55)}`,
          },
        }}
      >
        <WhatsApp />
      </Fab>
    </>
  );
}
