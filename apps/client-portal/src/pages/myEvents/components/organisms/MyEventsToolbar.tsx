import { Box, FacetSelect, SearchField, StatusTabs, type StatusTabOption } from '@sinnapi/ui';
import { EVENT_SORT_OPTIONS, type EventTab } from '../../schema';
import type { useEventListView } from '../../hooks/useEventListView';

type Props = {
  tabs: StatusTabOption<EventTab>[];
  view: ReturnType<typeof useEventListView>;
};

/**
 * Tabs on the left, search and sort on the right, on one hairline from `md`.
 * On phones the tabs take the full width and the controls drop below them,
 * search growing and sort keeping a fixed, thumb-sized width.
 */
export default function MyEventsToolbar({ tabs, view }: Props) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'stretch', md: 'flex-end' },
        gap: { xs: 1.5, md: 2 },
        borderBottom: { md: 1 },
        borderColor: { md: 'divider' },
        mb: { xs: 2, md: 2.5 },
      }}
    >
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          // StatusTabs draws its own hairline and margin; on desktop the row owns them.
          '& > div': { mb: { md: 0 }, borderBottom: { md: 0 } },
        }}
      >
        <StatusTabs
          options={tabs}
          value={view.tab}
          onChange={view.setTab}
          ariaLabel="Filter events"
        />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, pb: { md: 1.25 }, alignItems: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0, width: { md: 260 } }}>
          <SearchField
            size="small"
            value={view.searchDraft}
            onChange={view.setSearch}
            onClear={view.clearSearch}
            placeholder="Search events"
            ariaLabel="Search events"
          />
        </Box>
        <Box sx={{ width: { xs: 150, sm: 180 }, flexShrink: 0 }}>
          <FacetSelect
            label="Sort by"
            value={view.sort}
            onChange={view.setSort}
            options={EVENT_SORT_OPTIONS}
            hideAnyOption
          />
        </Box>
      </Box>
    </Box>
  );
}
