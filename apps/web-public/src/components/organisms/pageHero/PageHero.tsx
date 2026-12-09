import type { ElementType, ReactNode } from 'react';
import Image from 'next/image';
import { Box, Container, Stack, Typography } from '@sinnapi/ui/atoms';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import { charcoalSurface, sectionSurface, withAlpha } from '@sinnapi/ui/tokens';
import type { LocalImage } from '@/lib/assets';
import { DARK, DARK_GOLD, GOLD_INK, TEAL_INK, enter, rise } from '@/lib/heroStyle';

/** A tick: plain text gets the gold check; pass an icon for e.g. a date. */
export type PageHeroTick = string | { label: string; Icon?: ElementType };

export type PageHeroProps = {
  /** The page's one `<h1>`. */
  title: ReactNode;
  /** Two or three short points, read at a glance. They replace a subtitle sentence. */
  ticks: PageHeroTick[];
  /** Decorative background photo (shown on the right on desktop). */
  image: LocalImage;
  /** CSS `object-position` for the photo, to keep its subject in view. */
  imagePosition?: string;
  /** The action row: buttons (`PageHeroActions`) or a search box. */
  children?: ReactNode;
};

const IVORY = sectionSurface.soft;
const CHARCOAL = charcoalSurface.canvas;
const TITLE_ID = 'page-hero-title';
/** Desktop height of a one-line-title header with an action row. */
const MIN_HEIGHT_MD = 240;

/**
 * Ivory-to-transparent wash, left to right. Solid behind the text column, then
 * fading so the photo shows through on the right. Phones get a near-solid wash
 * over the whole photo instead, since the text spans the full width there.
 */
const wash = (c: string) => ({
  xs: `linear-gradient(180deg, ${withAlpha(c, 0.9)} 0%, ${withAlpha(c, 0.84)} 100%)`,
  md: `linear-gradient(90deg, ${c} 0%, ${c} 42%, ${withAlpha(c, 0.82)} 56%, ${withAlpha(c, 0.25)} 78%, ${withAlpha(c, 0.1)} 100%)`,
});

/**
 * The one page header for the public site (product decision, 2026-12-05):
 * every page — Vendors, Events, Offers, About, How it works, Pricing, Contact,
 * Apply, FAQ, the vendor landing pages and the legal pages — uses this design.
 * Only the content differs: title, ticks, photo and the action row. Home and
 * the event/vendor detail pages keep their own heroes, which show that
 * page's own pictures.
 *
 * Layout: h1, a row of ticks, then the action row, on a light ivory surface
 * with a softly washed photo. Slim on purpose (~240px on desktop) so each
 * page's real content starts on the first screen; ticks replace the subtitle
 * sentence because a few words scan faster than a paragraph for visitors who
 * skim.
 *
 * Readability: the text never sits on bare photo. On desktop the photo only
 * shows on the right, past the text column; on phones it sits under an 84–90%
 * wash. Dark ink stays well above WCAG's 4.5:1 whatever part of the image is
 * behind it (Smashing/NN-g guidance on text over images). The bundled photos
 * are ~900px squares, so on desktop the photo fills only the right ~60%, close
 * to its natural size, instead of being stretched and going soft.
 *
 * Dark mode swaps the ivory for the charcoal canvas (the charcoal scheme's
 * no-hue-tilt rule), with the same shape of wash.
 *
 * Entrance: the headline only rises (never fades) so it can't delay Largest
 * Contentful Paint; ticks and actions fade up just after. CSS-only, so this
 * stays a Server Component; still for reduced-motion visitors.
 */
export default function PageHero({
  title,
  ticks,
  image,
  imagePosition = '50% 45%',
  children,
}: PageHeroProps) {
  return (
    <Box
      component="section"
      aria-labelledby={TITLE_ID}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        // One height on desktop whatever the content: a header without an
        // action row (Offers, legal, landing pages) would otherwise read as a
        // thinner, different banner. Content is centred in it. Phones keep
        // the natural height, to save space.
        display: 'flex',
        alignItems: 'center',
        minHeight: { md: MIN_HEIGHT_MD },
        bgcolor: IVORY,
        color: TEAL_INK,
        borderBottom: 1,
        borderColor: 'divider',
        [DARK]: { bgcolor: CHARCOAL, color: 'text.primary' },
      }}
    >
      {/* Decorative photo: empty alt, hidden from assistive tech. */}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: { xs: '100%', md: '62%' },
        }}
      >
        <Image
          src={image.src}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="(min-width: 900px) 62vw, 100vw"
          style={{ objectFit: 'cover', objectPosition: imagePosition }}
        />
      </Box>

      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: wash(IVORY),
          [DARK]: { background: wash(CHARCOAL) },
        }}
      />

      <Container sx={{ position: 'relative', width: '100%', pt: { xs: 3, md: 5 }, pb: { xs: 3, md: 4 } }}>
        <Box sx={{ maxWidth: 760 }}>
          <Typography
            id={TITLE_ID}
            variant="h1"
            sx={{
              color: 'inherit',
              fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
              lineHeight: 1.1,
              ...rise(0),
            }}
          >
            {title}
          </Typography>

          {ticks.length > 0 && (
            <Stack
              component="ul"
              direction="row"
              useFlexGap
              flexWrap="wrap"
              sx={{
                listStyle: 'none',
                p: 0,
                mt: 1,
                mb: children ? { xs: 2.5, md: 3 } : 0,
                columnGap: { xs: 2, md: 3 },
                // Tight rows: on a phone the ticks wrap to two lines and must
                // stay no taller than a one-sentence subtitle.
                rowGap: 0.25,
                ...enter(120),
              }}
            >
              {ticks.map((tick) => {
                const { label, Icon = CheckCircleRounded } =
                  typeof tick === 'string' ? { label: tick } : tick;
                return (
                  <Stack
                    key={label}
                    component="li"
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                  >
                    <Icon
                      aria-hidden
                      sx={{ fontSize: 18, color: GOLD_INK, [DARK]: { color: DARK_GOLD } }}
                    />
                    <Typography
                      component="span"
                      sx={{
                        fontSize: { xs: '1rem', md: '1.125rem' },
                        lineHeight: 1.4,
                        fontWeight: 600,
                        color: 'text.primary',
                      }}
                    >
                      {label}
                    </Typography>
                  </Stack>
                );
              })}
            </Stack>
          )}

          {children && <Box sx={enter(220)}>{children}</Box>}
        </Box>
      </Container>
    </Box>
  );
}
