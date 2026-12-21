import { Alert, Box, Button, Paper, Skeleton, Typography } from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { fullTime } from '@sinnapi/ui/posts';
import { useLiftRestriction, useRestrictions } from '../../hooks/postsModerationApi';
import { MODERATION_ERRORS, SCOPE_LABEL } from '../../schema';

/** Accounts currently stopped from posting or commenting, with Lift. */
export default function RestrictionsPanel({
  empty,
  canLift,
  onDone,
}: {
  empty: string;
  canLift: boolean;
  onDone: (message: string) => void;
}) {
  const q = useRestrictions();
  const lift = useLiftRestriction();
  const rows = q.data ?? [];

  if (q.isLoading) return <Skeleton variant="rounded" height={120} />;
  if (q.error) return <Alert severity="error">{rpcErrorMessage(q.error, MODERATION_ERRORS)}</Alert>;
  if (rows.length === 0)
    return (
      <Typography color="text.secondary" sx={{ py: 3 }}>
        {empty}
      </Typography>
    );

  return (
    <Paper variant="outlined" sx={{ borderRadius: 3.5, maxWidth: 900 }}>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rows.map((r) => (
          <Box
            component="li"
            key={r.id}
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'center',
              flexWrap: 'wrap',
              px: 2,
              py: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
              '&:last-of-type': { borderBottom: 0 },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 220 }}>
              <Typography sx={{ fontWeight: 700 }}>
                {r.account.name ?? 'No name'}
                {r.account.email ? (
                  <Typography component="span" color="text.secondary">
                    {' '}
                    · {r.account.email}
                  </Typography>
                ) : null}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {SCOPE_LABEL[r.scope]} ·{' '}
                {r.ends_at ? `until ${fullTime(r.ends_at)}` : 'until lifted'} · by{' '}
                {r.created_by ?? 'Sinnapi'} on {fullTime(r.created_at)}
              </Typography>
              <Typography variant="body2">Reason: {r.reason}</Typography>
            </Box>
            {canLift && (
              <Button
                variant="outlined"
                color="inherit"
                disabled={lift.isPending}
                onClick={() =>
                  lift.mutate(r.id, {
                    onSuccess: () => onDone(`${r.account.name ?? 'The account'} can post again.`),
                  })
                }
                sx={{ minHeight: 44 }}
              >
                Lift
              </Button>
            )}
          </Box>
        ))}
      </Box>
      {lift.error && (
        <Alert severity="error" sx={{ m: 2 }}>
          {rpcErrorMessage(lift.error, MODERATION_ERRORS)}
        </Alert>
      )}
    </Paper>
  );
}
