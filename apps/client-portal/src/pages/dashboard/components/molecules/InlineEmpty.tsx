import { Link as RouterLink } from 'react-router-dom';
import { Link, Stack, Typography } from '@sinnapi/ui';

type Props = { text: string; cta?: { to: string; label: string } };

/**
 * A one-line empty state: what is missing and the one next step. The panel
 * shrinks to fit it instead of holding a tall, mostly blank box open.
 */
export default function InlineEmpty({ text, cta }: Props) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      columnGap={1}
      alignItems="baseline"
      sx={{ py: 1.25, px: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}
    >
      <Typography variant="body2" color="text.secondary">
        {text}
      </Typography>
      {cta && (
        <Link
          component={RouterLink}
          to={cta.to}
          underline="hover"
          variant="body2"
          sx={{ fontWeight: 600 }}
        >
          {cta.label} ›
        </Link>
      )}
    </Stack>
  );
}
