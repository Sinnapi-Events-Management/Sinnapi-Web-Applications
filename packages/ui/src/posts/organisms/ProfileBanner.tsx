'use client';
import { Fragment, type ReactNode } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { PostAvatar } from '../atoms/PostAvatar';
import type { PostAuthor } from '../types';

export type ProfileBannerProps = {
  author: PostAuthor;
  /** Sits right after the name: a verified / official mark. */
  badge?: ReactNode;
  /** Short facts, joined by "·": category, city, rating. */
  facts?: ReactNode[];
  /** Counts: followers, following, posts. */
  stats?: ReactNode[];
  /** Buttons. Put the one primary action (filled) first. */
  actions?: ReactNode;
  /** Below the actions, e.g. a "you blocked this account" notice. */
  children?: ReactNode;
};

/**
 * The top of a profile, laid out like a LinkedIn company page: a soft gold
 * banner, the logo overlapping its lower edge, then name → facts → counts →
 * actions, read top to bottom. One column on every screen size, so nothing
 * has to reflow on a phone. Used by the posts author page and the client
 * portal's business profile, so both look the same.
 */
export function ProfileBanner({
  author,
  badge,
  facts = [],
  stats = [],
  actions,
  children,
}: ProfileBannerProps) {
  const isVendor = author.kind === 'vendor';
  const shownFacts = facts.filter(Boolean);
  const shownStats = stats.filter(Boolean);

  return (
    <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
      <Box
        aria-hidden
        sx={{
          height: { xs: 76, sm: 104 },
          background:
            'radial-gradient(120% 140% at 100% 0%, #EAD7A4 0%, rgba(234,215,164,0) 55%), linear-gradient(120deg, #FBF6E9 0%, #F5EAD0 100%)',
          '[data-mui-color-scheme="dark"] &': {
            background:
              'radial-gradient(120% 140% at 100% 0%, rgba(246,208,100,0.22) 0%, rgba(246,208,100,0) 60%), linear-gradient(120deg, rgba(246,208,100,0.10), rgba(246,208,100,0.03))',
          },
        }}
      />
      <Box sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 2.5 } }}>
        <Box
          sx={{
            display: 'inline-flex',
            mt: { xs: '-40px', sm: '-48px' },
            p: '4px',
            bgcolor: 'background.paper',
            borderRadius: isVendor ? '18px' : '50%',
            boxShadow: '0 1px 3px rgba(26, 19, 32, 0.12)',
          }}
        >
          <PostAvatar author={author} size={88} />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25 }}>
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.6rem', sm: '2rem' },
              lineHeight: 1.2,
              overflowWrap: 'anywhere',
            }}
          >
            {author.name}
          </Typography>
          {badge}
        </Box>

        {shownFacts.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              columnGap: 1,
              rowGap: 0.5,
              mt: 0.5,
              color: 'text.secondary',
            }}
          >
            {shownFacts.map((f, i) => (
              <Fragment key={i}>
                {i > 0 && <span aria-hidden>·</span>}
                <Box
                  component="span"
                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                >
                  {f}
                </Box>
              </Fragment>
            ))}
          </Box>
        )}

        {shownStats.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              columnGap: 2.5,
              rowGap: 0.5,
              mt: 1,
              fontSize: '1.05rem',
            }}
          >
            {shownStats.map((s, i) => (
              <Box component="span" key={i} sx={{ display: 'inline-flex', alignItems: 'baseline' }}>
                {s}
              </Box>
            ))}
          </Box>
        )}

        {actions && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 2 }}>
            {actions}
          </Box>
        )}
        {children && <Box sx={{ mt: 2 }}>{children}</Box>}
      </Box>
    </Paper>
  );
}

/** "12 followers": the number in body ink, the word quieter. */
export function ProfileStat({ value, one, many }: { value: number; one: string; many?: string }) {
  return (
    <>
      <Box component="strong" sx={{ fontWeight: 700, color: 'text.primary' }}>
        {value.toLocaleString('en-UG')}
      </Box>
      <Box component="span" sx={{ color: 'text.secondary', ml: 0.5 }}>
        {value === 1 ? one : (many ?? `${one}s`)}
      </Box>
    </>
  );
}
