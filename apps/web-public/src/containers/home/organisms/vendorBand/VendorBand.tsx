import NextLink from 'next/link';
import Image from 'next/image';
import { Box, Button, Container, Stack, Typography } from '@sinnapi/ui/atoms';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import NotificationsActiveRounded from '@mui/icons-material/NotificationsActiveRounded';
import { common, palette, sectionSurface, withAlpha } from '@sinnapi/ui/tokens';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { staggerDelay } from '@/lib/motion';
import { IMAGES } from '@/lib/assets';

/** Platform facts only — each one is something the vendor portal does today. */
const BENEFITS = [
  'Receive quote requests from clients planning real events',
  'Get paid safely — client deposits are held in escrow',
  'Instant WhatsApp alerts when a new request comes in',
  'Show off your work with photos, videos and packages',
];

const TEAL = palette.light.primary.main;
const TEAL_INK = palette.light.primary.dark;
const GOLD = palette.light.secondary.main;
/** Deep gold for small marks on ivory (3.7:1); the brighter golds wash out there. */
const GOLD_INK = palette.light.secondary.dark;
const DARK = '[data-mui-color-scheme="dark"] &';

/**
 * Supply-side recruitment band, on the warm ivory section surface (a calm light
 * band, not a saturated field). Gold is the vendor colour across the site, so it
 * is spent only as the accent: the "List your business" button (deep-teal label,
 * 4.9:1) and the small marks. It lists the benefits a vendor actually gets, one
 * primary door to /apply and a secondary one to pricing. The photo carries a
 * clearly-illustrative "new quote request" card to show the product, not to
 * claim activity.
 */
export default function VendorBand() {
  return (
    <Box
      component="section"
      aria-labelledby="home-vendor-band-title"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: sectionSurface.soft,
        color: 'text.primary',
        // Ivory is a small step from the page canvas above, so mark the edge.
        // The promises ribbon below brings its own top hairline.
        borderTop: `1px solid ${sectionSurface.softBorder}`,
        [DARK]: {
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBlock: 1,
          borderColor: 'divider',
        },
      }}
    >
      <Container sx={{ py: { xs: 7, md: 10 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: { xs: 5, md: 8 },
            alignItems: 'center',
          }}
        >
          <Box>
            <ScrollReveal>
              <Typography
                variant="overline"
                sx={{
                  color: GOLD_INK,
                  letterSpacing: '0.18em',
                  [DARK]: { color: 'secondary.main' },
                }}
              >
                For vendors
              </Typography>
              <Typography
                id="home-vendor-band-title"
                variant="h2"
                sx={{ mt: 0.5, color: 'inherit' }}
              >
                Grow your event business with Sinnapi
              </Typography>
            </ScrollReveal>

            <Stack component="ul" spacing={1.75} sx={{ listStyle: 'none', p: 0, m: 0, mt: 3.5 }}>
              {BENEFITS.map((b, i) => (
                <ScrollReveal key={b} component="li" variant="left" delay={staggerDelay(i, 80)}>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <CheckCircleRounded
                      sx={{
                        mt: '3px',
                        fontSize: 22,
                        color: TEAL,
                        [DARK]: { color: 'secondary.main' },
                      }}
                    />
                    <Typography sx={{ fontSize: { xs: 18, md: 20 }, lineHeight: 1.4 }}>
                      {b}
                    </Typography>
                  </Stack>
                </ScrollReveal>
              ))}
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4.5 }}>
              <Button
                component={NextLink}
                href="/apply"
                size="large"
                variant="contained"
                sx={{
                  bgcolor: GOLD,
                  color: TEAL_INK,
                  boxShadow: 'none',
                  transition: 'transform .2s ease, box-shadow .2s ease',
                  // Keep the gold on hover (white/teal on the darker golds fails
                  // AA); lift instead.
                  '&:hover': {
                    bgcolor: GOLD,
                    transform: 'translateY(-1px)',
                    boxShadow: `0 10px 24px ${withAlpha(GOLD_INK, 0.3)}`,
                  },
                  [DARK]: {
                    bgcolor: 'secondary.main',
                    color: 'secondary.contrastText',
                    '&:hover': { bgcolor: 'secondary.main' },
                  },
                }}
              >
                List your business
              </Button>
              <Button
                component={NextLink}
                href="/pricing"
                size="large"
                variant="outlined"
                sx={{
                  color: TEAL,
                  borderColor: withAlpha(TEAL, 0.45),
                  '&:hover': { borderColor: TEAL, bgcolor: withAlpha(TEAL, 0.05) },
                  [DARK]: {
                    color: 'text.primary',
                    borderColor: 'divider',
                    '&:hover': { borderColor: 'text.secondary', bgcolor: 'action.hover' },
                  },
                }}
              >
                See plans & pricing
              </Button>
            </Stack>
          </Box>

          <ScrollReveal
            variant="right"
            sx={{ position: 'relative', maxWidth: 520, width: '100%', mx: 'auto' }}
          >
            <Box
              sx={{
                position: 'relative',
                aspectRatio: '5 / 4',
                borderRadius: '28px',
                overflow: 'hidden',
                // Softer, teal-tinted shadow: a black 30% shadow reads muddy on ivory.
                boxShadow: `0 30px 60px ${withAlpha(TEAL_INK, 0.18)}`,
                [DARK]: { boxShadow: `0 30px 60px ${withAlpha(common.black, 0.3)}` },
              }}
            >
              <Image
                src={IMAGES.ceremonyLawn.src}
                alt={IMAGES.ceremonyLawn.alt}
                fill
                placeholder="blur"
                sizes="(min-width: 900px) 40vw, 90vw"
                style={{ objectFit: 'cover' }}
              />
            </Box>
            {/* Illustrative product card — shows what a vendor receives. */}
            <Box
              aria-label="Example: a new quote request notification"
              role="img"
              sx={{
                position: 'absolute',
                left: { xs: 12, md: -28 },
                bottom: { xs: -22, md: 28 },
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 1.75,
                pr: 2.5,
                borderRadius: '18px',
                bgcolor: common.white,
                // The card stays white in both schemes, so its ink is pinned
                // to the light palette rather than the scheme's text colour.
                color: palette.light.text.primary,
                boxShadow: `0 18px 40px ${withAlpha(TEAL_INK, 0.16)}`,
                [DARK]: { boxShadow: `0 18px 40px ${withAlpha(common.black, 0.28)}` },
                '@keyframes vendorBandFloat': {
                  '0%, 100%': { transform: 'translateY(0)' },
                  '50%': { transform: 'translateY(-6px)' },
                },
                animation: 'vendorBandFloat 5s ease-in-out infinite',
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: '12px',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: withAlpha(GOLD, 0.15),
                  color: GOLD_INK,
                }}
              >
                <NotificationsActiveRounded />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>
                  New quote request
                </Typography>
                <Typography
                  sx={{ fontSize: 14, color: palette.light.text.secondary, lineHeight: 1.3 }}
                >
                  Wedding decor · 250 guests
                </Typography>
              </Box>
            </Box>
          </ScrollReveal>
        </Box>
      </Container>
    </Box>
  );
}
