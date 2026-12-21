import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, ListItemButton, Typography } from '@sinnapi/ui';

type Props = {
  to: string;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  /** Colour the title, e.g. `error.main` for something overdue. */
  titleColor?: string;
  bold?: boolean;
};

/**
 * The one compact row every dashboard list uses — to-dos, bookings, activity —
 * so they share a height (~52px), a hover and a whole-row link.
 */
export default function ListRow({
  to,
  leading,
  title,
  subtitle,
  trailing,
  titleColor = 'text.primary',
  bold = true,
}: Props) {
  return (
    <ListItemButton
      component={RouterLink}
      to={to}
      sx={{ px: 2, py: 0.75, gap: 1.5, alignItems: 'center', minHeight: 52 }}
    >
      {leading}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="body2"
          fontWeight={bold ? 600 : 400}
          color={titleColor}
          noWrap
          sx={{ lineHeight: 1.4 }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {subtitle}
          </Typography>
        )}
      </Box>
      {trailing}
    </ListItemButton>
  );
}
