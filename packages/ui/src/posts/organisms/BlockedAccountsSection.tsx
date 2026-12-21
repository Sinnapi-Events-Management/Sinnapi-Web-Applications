'use client';
import { Stack, Typography } from '@mui/material';
import BlockIcon from '@mui/icons-material/Block';
import { SectionCard } from '../../organisms/SectionCard';
import { BlockedAccountsList } from './FollowList';

/**
 * Settings → Blocked accounts, the same card in the client and vendor
 * portals. Blocking happens on a post or an author page; this is the only
 * place to see everyone at once and undo it.
 */
export function BlockedAccountsSection() {
  return (
    <SectionCard title="Blocked accounts" icon={<BlockIcon />} accent="secondary">
      <Stack spacing={2}>
        <Typography color="text.secondary">
          People you block can’t see your posts or comment on them, and you won’t see theirs.
          Blocking a business blocks its owner. They aren’t told.
        </Typography>
        <BlockedAccountsList />
      </Stack>
    </SectionCard>
  );
}
