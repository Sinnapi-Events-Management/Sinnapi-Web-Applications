import { Alert, Box, PageTitle, Paper, QueryState, Typography } from '@sinnapi/ui';
import { fullTime } from '@sinnapi/ui/posts';
import { rpcErrorMessage } from '@sinnapi/ui';
import PostCasePanel from '@/pages/postsModeration/components/organisms/PostCasePanel';
import { MODERATION_ERRORS } from '@/pages/postsModeration/schema';
import { usePostModerationCase } from './hooks/usePostModerationCase';

const ACTION_LABEL: Record<string, string> = {
  'post.publish': 'Re-published',
  'post.remove': 'Removed',
};

/**
 * One post's case: where admin alerts and "Open case" land. Same panel as
 * the queue, plus every decision ever taken on it.
 */
export default function PostModerationCase() {
  const { q, canRestrict, done } = usePostModerationCase();
  return (
    <>
      <PageTitle title="Post" subtitle="Everything Sinnapi knows about this post." />
      <QueryState isLoading={q.isLoading} error={null}>
        {q.error || !q.data ? (
          <Alert severity="info">{rpcErrorMessage(q.error, MODERATION_ERRORS)}</Alert>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, maxWidth: 820 }}>
            <PostCasePanel
              row={q.data}
              canRestrict={canRestrict}
              onDecided={done}
              showOpenLink={false}
            />
            <Paper variant="outlined" sx={{ borderRadius: 3.5, p: 2.5 }} component="section">
              <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
                History
              </Typography>
              {q.data.history.length === 0 ? (
                <Typography color="text.secondary">No decisions yet.</Typography>
              ) : (
                <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
                  {q.data.history.map((h, i) => (
                    <li key={i}>
                      <Typography variant="body2">
                        <strong>{ACTION_LABEL[h.action] ?? h.action}</strong> by{' '}
                        {h.actor ?? 'Sinnapi'} on {fullTime(h.at)}
                        {typeof h.after?.reason === 'string' && h.after.reason
                          ? ` — ${h.after.reason}`
                          : ''}
                      </Typography>
                    </li>
                  ))}
                </Box>
              )}
            </Paper>
          </Box>
        )}
      </QueryState>
    </>
  );
}
