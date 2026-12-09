'use client';
import { Paper, TextField, IconButton, Button } from '@sinnapi/ui/atoms';
import { Search, Close } from '@mui/icons-material';

export type PageHeroSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  placeholder: string;
  /** Accessible name of the input, e.g. "Search vendors". */
  label: string;
  /** Clearing also drops filters: the ✕ has to say so. */
  clearsFilters?: boolean;
};

/**
 * The search box for a `PageHero` action row (Vendors, Events). Presentational:
 * each page passes its own search-as-you-type hook's state in.
 *
 * Has a visible Search button even though results update as you type: many of
 * our visitors expect to press something after typing, and a box with no
 * button reads to them as "I haven't searched yet". Large on purpose: a 52px
 * pill is an easy thumb target, and 16px text keeps iOS from zooming the page
 * when the box is focused.
 */
export default function PageHeroSearch({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder,
  label,
  clearsFilters = false,
}: PageHeroSearchProps) {
  const clearLabel = clearsFilters ? 'Clear search and filters' : 'Clear search';

  return (
    <Paper
      component="form"
      role="search"
      elevation={0}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        minHeight: 52,
        p: 0.5,
        pl: 2,
        borderRadius: 999,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: (theme) => theme.shadows[1],
        transition: 'border-color .2s ease, box-shadow .2s ease',
        '&:focus-within': {
          borderColor: 'primary.main',
          boxShadow: (theme) => theme.shadows[3],
        },
      }}
    >
      <Search sx={{ color: 'text.secondary', fontSize: 22, flexShrink: 0 }} />
      <TextField
        name="q"
        variant="standard"
        fullWidth
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        InputProps={{ disableUnderline: true }}
        inputProps={{ 'aria-label': label, enterKeyHint: 'search' }}
        sx={{
          mx: 1.25,
          '& .MuiInputBase-input': { py: 1, fontSize: 16, textOverflow: 'ellipsis' },
        }}
      />
      {value && (
        <IconButton
          aria-label={clearLabel}
          title={clearLabel}
          size="small"
          onClick={onClear}
          sx={{ mr: 0.5, flexShrink: 0 }}
        >
          <Close fontSize="small" />
        </IconButton>
      )}
      <Button
        type="submit"
        variant="contained"
        disableElevation
        sx={{ flexShrink: 0, borderRadius: 999, minHeight: 44, px: { xs: 2, sm: 3 }, fontWeight: 700 }}
      >
        Search
      </Button>
    </Paper>
  );
}
