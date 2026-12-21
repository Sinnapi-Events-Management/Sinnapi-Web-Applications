import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@sinnapi/ui';

type Props = { title: string; action?: ReactNode; children: ReactNode };

/**
 * One block of a details modal (Payments, Escrow): a small heading with an optional
 * control on its right, over a hairline-framed body. Quiet on purpose (no
 * accent bar or icon badge), the same restraint as the dashboard's panels:
 * the modal already has a title, so the sections only need labels.
 */
export default function DetailSection({ title, action, children }: Props) {
  return (
    <Box component="section" aria-label={title}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{ mb: 1.25, minHeight: 32 }}
      >
        <Typography
          variant="overline"
          component="h3"
          color="text.secondary"
          sx={{ fontWeight: 700, letterSpacing: 0.8, lineHeight: 1.5 }}
        >
          {title}
        </Typography>
        {action}
      </Stack>
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 3,
          px: { xs: 1.5, sm: 2 },
          py: 1.5,
          bgcolor: 'background.paper',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
