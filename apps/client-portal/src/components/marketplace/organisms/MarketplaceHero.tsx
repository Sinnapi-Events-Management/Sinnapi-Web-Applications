import { Box, Button, SearchField, Stack, Typography } from '@sinnapi/ui';
import type { SearchTerm } from '@sinnapi/ui';
import type { SvgIconComponent } from '@mui/icons-material';
import { GOLD_TONE } from '@sinnapi/ui/tokens';

export type HeroPoint = { icon: SvgIconComponent; text: string };

type Props = {
  search: SearchTerm;
  title: string;
  subtitle: string;
  placeholder: string;
  /** Accessible name of the search box, e.g. "Search vendors". */
  searchLabel: string;
  /** Short facts under the search — each must be something the platform actually does. */
  points?: HeroPoint[];
};

/**
 * A marketplace page header (Discover, Offers): title, the one-line promise,
 * and the primary control — a large search field. Search is the action most clients start with, so it
 * gets the hero's width instead of sharing a row with five dropdowns.
 *
 * It stays a real `<form role="search">`: Enter flushes the pending debounce
 * (someone who presses it has said they're done), and phone keyboards only
 * offer a search key inside a form. The Search button does the same for
 * people who don't think to press Enter; there is no other submit step —
 * typing already drives the grid.
 */
export default function MarketplaceHero({
  search,
  title,
  subtitle,
  placeholder,
  searchLabel,
  points = [],
}: Props) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 4,
        border: 1,
        borderColor: 'divider',
        px: { xs: 2, sm: 3, md: 4 },
        py: { xs: 2.5, sm: 3, md: 3.5 },
        mb: { xs: 2, md: 2.5 },
        bgcolor: 'background.paper',
        backgroundImage: `radial-gradient(120% 140% at 100% 0%, ${GOLD_TONE.light.bg} 0%, transparent 60%)`,
        '[data-mui-color-scheme="dark"] &': {
          backgroundImage: `radial-gradient(120% 140% at 100% 0%, ${GOLD_TONE.dark.bg} 0%, transparent 60%)`,
        },
      }}
    >
      <Typography
        variant="h3"
        component="h1"
        sx={{ fontSize: { xs: 28, sm: 34, md: 40 }, lineHeight: 1.15, fontWeight: 600 }}
      >
        {title}
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ mt: 0.75, fontSize: { xs: 16, md: 18 }, maxWidth: 640 }}
      >
        {subtitle}
      </Typography>

      <Stack
        component="form"
        role="search"
        direction="row"
        spacing={1}
        onSubmit={(event) => {
          event.preventDefault();
          search.flush();
        }}
        sx={{ mt: { xs: 2, md: 2.5 }, maxWidth: 760 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <SearchField
            value={search.input}
            onChange={search.setInput}
            onClear={search.clear}
            size="medium"
            placeholder={placeholder}
            ariaLabel={searchLabel}
            inputProps={{ 'aria-label': searchLabel, enterKeyHint: 'search' }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 999,
                bgcolor: 'background.paper',
                height: { xs: 48, md: 54 },
                pl: 1,
                fontSize: 17,
              },
            }}
          />
        </Box>
        <Button
          type="submit"
          variant="contained"
          size="large"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            borderRadius: 999,
            px: 3.5,
            height: { sm: 48, md: 54 },
            flexShrink: 0,
          }}
        >
          Search
        </Button>
      </Stack>

      {points.length > 0 && (
        <Stack
          direction="row"
          flexWrap="wrap"
          useFlexGap
          columnGap={2.5}
          rowGap={0.75}
          sx={{ mt: 1.75 }}
        >
          {points.map(({ icon: Icon, text }) => (
            <Stack
              key={text}
              direction="row"
              spacing={0.75}
              alignItems="center"
              sx={{ color: 'text.secondary' }}
            >
              <Icon sx={{ fontSize: 17, color: 'secondary.main' }} aria-hidden />
              <Typography variant="body2">{text}</Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  );
}
