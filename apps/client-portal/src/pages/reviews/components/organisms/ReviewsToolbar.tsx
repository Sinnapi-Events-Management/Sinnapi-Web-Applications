import { Box, FacetSelect, SearchField, StatusTabs, type StatusTabOption } from '@sinnapi/ui';
import { sortOptionsFor, type ReviewTab } from '../../schema';
import type { ReviewListView } from '../../hooks/useReviewListView';

type Props = {
  tabs: StatusTabOption<ReviewTab>[];
  view: ReviewListView;
};

/**
 * Tabs on the left, search and sort on the right, on one hairline from `md`
 * (the same toolbar as My Events). On phones the tabs take the full width and
 * the controls drop below them: search grows, sort keeps a fixed width.
 */
export default function ReviewsToolbar({ tabs, view }: Props) {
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
          '& > div': { mb: { md: 0 }, borderBottom: { md: 0 } },
        }}
      >
        <StatusTabs
          options={tabs}
          value={view.tab}
          onChange={view.setTab}
          ariaLabel="Filter ratings"
        />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, pb: { md: 1.25 }, alignItems: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0, width: { md: 240 } }}>
          <SearchField
            size="small"
            value={view.searchDraft}
            onChange={view.setSearch}
            onClear={view.clearSearch}
            placeholder="Search vendor or booking"
            ariaLabel="Search ratings by vendor, event or booking code"
          />
        </Box>
        <Box sx={{ width: { xs: 140, sm: 170 }, flexShrink: 0 }}>
          <FacetSelect
            label="Sort by"
            value={view.sort}
            onChange={view.setSort}
            options={sortOptionsFor(view.tab)}
            hideAnyOption
          />
        </Box>
      </Box>
    </Box>
  );
}
