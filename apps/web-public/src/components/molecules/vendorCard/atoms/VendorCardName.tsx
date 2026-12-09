import { Box, Typography } from '@sinnapi/ui/atoms';
import VerifiedIcon from '@mui/icons-material/Verified';

/** Non-breaking space, kept as an escape so it stays visible in the source. */
const NBSP = ' ';

/**
 * A vendor's name with the verified tick, shared by the listing card and the
 * featured card so the two can't drift apart.
 *
 * Up to two lines, then an ellipsis. A single line cut "Malaika Moments
 * Photography" down to "Malaika Moments Photog…", hiding the very word that
 * says what the vendor does. The full name stays in `title` for a hover.
 *
 * The tick is inline, so it always sits right after the name. As a separate
 * flex item it was pushed to the card's far edge whenever the name wrapped,
 * since a wrapped block takes the full width. The last word and the tick wrap
 * as one unit: a non-breaking space alone isn't enough, because browsers may
 * still break beside an inline icon, which left the tick alone on a new line.
 */
export default function VendorCardName({ name }: Readonly<{ name: string }>) {
  const trimmed = name.trim();
  const cut = trimmed.lastIndexOf(' ') + 1;
  const head = trimmed.slice(0, cut);
  const tail = trimmed.slice(cut);

  return (
    <Typography
      variant="h6"
      title={name}
      sx={{
        lineHeight: 1.25,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        overflowWrap: 'anywhere',
      }}
    >
      {head}
      <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
        {tail}
        {NBSP}
        <VerifiedIcon
          color="primary"
          titleAccess="Verified vendor"
          sx={{ fontSize: 18, verticalAlign: '-3px' }}
        />
      </Box>
    </Typography>
  );
}
