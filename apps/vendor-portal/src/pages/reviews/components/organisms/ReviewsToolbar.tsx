import { Box, Chip, FacetSelect, SearchField, StatusTabs, type StatusTabOption } from '@sinnapi/ui';
import { REPLY_FILTERS, REVIEW_SORTS, type ReplyFilter } from '../../schema';
import type { ReviewFilters } from '../../hooks/useReviewFilters';

type Props = {
  counts: Record<ReplyFilter, number>;
  filters: ReviewFilters;
};

/**
 * Tabs on the left, search and sort on the right, on one hairline from `md`
 * (the same toolbar as the client's My ratings and My Events). On phones the
 * tabs take the full width and the controls drop below: search grows, sort
 * keeps a fixed width.
 *
 * The score filter is set on the rating bars but cleared here too, as a chip:
 * a filter you can only turn off by remembering where you turned it on is a
 * trap.
 */
export default function ReviewsToolbar({ counts, filters }: Props) {
  const tabs: StatusTabOption<ReplyFilter>[] = REPLY_FILTERS.map((option) => ({
    ...option,
    count: counts[option.value],
  }));

  return (
    <Box sx={{ mb: { xs: 2, md: 2.5 } }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'flex-end' },
          gap: { xs: 1.5, md: 2 },
          borderBottom: { md: 1 },
          borderColor: { md: 'divider' },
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
            value={filters.reply}
            onChange={filters.setReply}
            ariaLabel="Filter reviews by whether you have replied"
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 1, pb: { md: 1.25 }, alignItems: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0, width: { md: 220 } }}>
            <SearchField
              size="small"
              value={filters.term}
              onChange={filters.setTerm}
              onClear={filters.clearTerm}
              placeholder="Search reviews"
              ariaLabel="Search reviews by client, words, event or booking code"
            />
          </Box>
          <Box sx={{ width: { xs: 140, sm: 170 }, flexShrink: 0 }}>
            <FacetSelect
              label="Sort by"
              value={filters.sort}
              onChange={filters.setSort}
              options={REVIEW_SORTS}
              hideAnyOption
            />
          </Box>
        </Box>
      </Box>

      {filters.star !== 0 && (
        <Chip
          label={`${filters.star}-star reviews only`}
          onDelete={() => filters.toggleStar(0)}
          size="small"
          variant="outlined"
          sx={{ mt: 1.5, fontWeight: 600 }}
        />
      )}
    </Box>
  );
}
