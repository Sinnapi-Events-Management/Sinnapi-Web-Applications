'use client';
import { Avatar } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import { Box, Tooltip } from '@mui/material';
import { initials } from '../schema/copy';
import { goldToneSx } from './goldTone';
import type { PostAuthor } from '../types';

/**
 * A business is a rounded square (its logo), a person a circle, Sinnapi the
 * teal mark — the shape alone says who is talking before the name is read.
 */
export function PostAvatar({ author, size = 46 }: { author: PostAuthor; size?: number }) {
  const isVendor = author.kind === 'vendor';
  const isSinnapi = author.kind === 'sinnapi';
  return (
    <Avatar
      src={author.avatar_url ?? undefined}
      alt=""
      variant={isVendor ? 'rounded' : 'circular'}
      sx={(t) => ({
        // A person's initials use the soft gold tone (7.2:1). Only without a
        // photo, so a picture never gets a gold ring.
        ...(!isVendor && !isSinnapi && !author.avatar_url ? goldToneSx : null),
        width: size,
        height: size,
        fontSize: size * 0.38,
        fontWeight: 700,
        borderRadius: isVendor ? '12px' : '50%',
        ...(isSinnapi && {
          bgcolor: t.palette.primary.main,
          color: t.palette.primary.contrastText,
        }),
        ...(isVendor && { bgcolor: t.palette.primary.lightest, color: t.palette.primary.main }),
        '& img': { objectFit: isVendor ? 'contain' : 'cover', bgcolor: 'background.paper' },
      })}
    >
      {isSinnapi ? 'S' : initials(author.name)}
    </Avatar>
  );
}

export function OfficialBadge() {
  return (
    <Tooltip title="Official Sinnapi account">
      <Box component="span" sx={{ display: 'inline-flex', color: 'primary.main' }}>
        <VerifiedIcon fontSize="small" titleAccess="Official Sinnapi account" />
      </Box>
    </Tooltip>
  );
}
