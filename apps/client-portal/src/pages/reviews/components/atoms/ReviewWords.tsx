import { Box, Typography } from '@sinnapi/ui';

type Props = { title: string | null; body: string | null };

/**
 * What the client wrote, set as a quote. It sits under the stars and above
 * the buttons that change it, so the content comes before the controls (the
 * old card put "Change your words" above the words). `pre-line` keeps the
 * paragraphs the client typed.
 */
export default function ReviewWords({ title, body }: Props) {
  if (!title?.trim() && !body?.trim()) return null;
  return (
    <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: 'divider' }}>
      {title?.trim() && (
        <Typography variant="subtitle2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
      )}
      {body?.trim() && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: title ? 0.25 : 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
        >
          {body}
        </Typography>
      )}
    </Box>
  );
}
