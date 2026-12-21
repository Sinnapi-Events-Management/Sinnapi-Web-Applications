import type { ReactNode } from 'react';
import { Box, Typography } from '@sinnapi/ui';

type Props = { title: string; children: ReactNode; id?: string };

/** One titled group in the filter panel, separated from the next by a hairline. */
export default function FilterSection({ title, children, id }: Props) {
  return (
    <Box
      component="fieldset"
      aria-labelledby={id}
      sx={{
        border: 0,
        m: 0,
        p: 0,
        py: 2,
        minWidth: 0,
        '& + &': { borderTop: 1, borderColor: 'divider' },
      }}
    >
      <Typography
        id={id}
        component="legend"
        variant="subtitle2"
        sx={{ fontWeight: 700, mb: 1, p: 0, letterSpacing: 0.2 }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}
