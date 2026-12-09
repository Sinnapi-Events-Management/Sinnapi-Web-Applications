import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { Button, Stack } from '@sinnapi/ui/atoms';

export type PageHeroAction = {
  label: string;
  href: string;
  /** Opens in a new tab (e.g. WhatsApp). `mailto:`/`tel:` links need no flag. */
  external?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
};

/** In-site paths go through Next's router; everything else is a plain `<a>`. */
function linkProps({ href, external }: PageHeroAction) {
  if (href.startsWith('/') && !external) return { component: NextLink, href };
  return {
    component: 'a',
    href,
    ...(external && { target: '_blank', rel: 'noopener noreferrer' }),
  } as const;
}

/**
 * The action row of a `PageHero`: one filled teal primary button, an optional
 * outlined secondary. Same height and weight as the Vendors search box, so a
 * header with buttons and a header with search read as one design.
 *
 * Sizes step down on phones and the row wraps, so two long labels never
 * squeeze or overflow.
 */
export default function PageHeroActions({
  primary,
  secondary,
}: {
  primary: PageHeroAction;
  secondary?: PageHeroAction;
}) {
  const sx = { minHeight: { xs: 44, md: 52 }, px: { xs: 2.5, md: 3.5 }, fontWeight: 700 };

  return (
    <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1.5}>
      <Button
        {...linkProps(primary)}
        variant="contained"
        disableElevation
        startIcon={primary.startIcon}
        endIcon={primary.endIcon}
        sx={sx}
      >
        {primary.label}
      </Button>
      {secondary && (
        <Button
          {...linkProps(secondary)}
          variant="outlined"
          startIcon={secondary.startIcon}
          endIcon={secondary.endIcon}
          sx={{ ...sx, bgcolor: 'background.paper' }}
        >
          {secondary.label}
        </Button>
      )}
    </Stack>
  );
}
