import { Box, Button, Typography } from '@mui/material';
import { fullTime } from '@sinnapi/ui/posts';
import { SCOPE_LABEL, type ModerationAccount } from '../../schema';

/**
 * Enough about the account to judge the post: how new it is, its record,
 * and whether it is already stopped from posting.
 */
export default function AccountSummary({
  account,
  onRestrict,
}: {
  account: ModerationAccount;
  /** Absent when the moderator lacks `posts.restrict`. */
  onRestrict?: () => void;
}) {
  const r = account.active_restriction;
  return (
    <Box component="section" aria-labelledby="account-title">
      <Typography id="account-title" component="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
        The account
      </Typography>
      <Typography variant="body2">
        {account.name ?? 'No name'}
        {account.email ? ` · ${account.email}` : ''}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Joined{' '}
        {new Date(account.joined_at).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}
        {account.is_new_account ? ' (new account)' : ''} · Removed before: {account.removed_posts}{' '}
        post{account.removed_posts === 1 ? '' : 's'}, {account.removed_comments} comment
        {account.removed_comments === 1 ? '' : 's'}
        {account.status !== 'active' ? ` · Account ${account.status}` : ''}
      </Typography>
      <Typography variant="body2" color={r ? 'error.main' : 'text.secondary'} sx={{ mt: 0.5 }}>
        Posting restriction:{' '}
        {r
          ? `${SCOPE_LABEL[r.scope]} ${r.ends_at ? `until ${fullTime(r.ends_at)}` : 'until lifted'} (${r.reason})`
          : 'None'}
      </Typography>
      {onRestrict && (
        <Button
          onClick={onRestrict}
          color="error"
          variant="text"
          sx={{ mt: 1, minHeight: 44, px: 0, fontWeight: 700 }}
        >
          {r ? 'Change restriction…' : 'Stop this account posting…'}
        </Button>
      )}
    </Box>
  );
}
