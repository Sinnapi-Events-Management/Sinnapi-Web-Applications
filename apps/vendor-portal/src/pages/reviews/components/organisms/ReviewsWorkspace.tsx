import { useEffect, useState } from 'react';
import { Box, QueryState } from '@sinnapi/ui';
import type { ReplyFilter } from '../../schema';
import { useReviews } from '../../hooks/useReviews';
import { useReviewFilters } from '../../hooks/useReviewFilters';
import RatingRail from './RatingRail';
import ReviewsToolbar from './ReviewsToolbar';
import ReviewsList, { ReviewsSkeleton } from './ReviewsList';
import { ReviewsAllReplied, ReviewsFirstRun, ReviewsTabEmpty } from './ReviewsEmpty';

/** Clears the portal's top bar when the rail sticks (same as the quote page). */
const RAIL_STICKY_TOP = 88;

/**
 * The reviews screen for one vendor (redesigned 2026-12-20, user's choices):
 * a sticky rating rail beside the list from `lg`, the same card above the list
 * below it; To reply / Replied / All tabs with search and sort; one column of
 * review cards.
 *
 * WHAT WENT. The pinned "Waiting for your reply" section above the score. It
 * showed the owed reviews a second time, vanished when the To reply tab was
 * picked (so the list jumped), and counted reviews moderation had pulled,
 * which the cards themselves did not. The To reply tab, opened by default
 * while anything is owed, now does that job alone.
 *
 * State is in two hooks: `useReviews` for the rows and every figure,
 * `useReviewFilters` for the controls, so a keystroke in search never
 * re-derives the score.
 */
export default function ReviewsWorkspace({ vendorId }: { vendorId: string }) {
  const { rows, bands, counts, stats, average, publishedCount, isLoading, error, isEmpty } =
    useReviews(vendorId);
  // The default tab is decided once, on the first load: answering the last
  // owed review must not flip the default to All and move the vendor off the
  // tab they are working (they see "All replied" instead).
  const [firstTab, setFirstTab] = useState<ReplyFilter | null>(null);
  useEffect(() => {
    if (firstTab === null && !isLoading) setFirstTab(counts['to-reply'] > 0 ? 'to-reply' : 'all');
  }, [firstTab, isLoading, counts]);
  const filters = useReviewFilters(rows, firstTab ?? 'to-reply');

  const renderList = () => {
    if (filters.visible.length > 0) return <ReviewsList rows={filters.visible} />;
    if (filters.reply === 'to-reply' && !filters.isNarrowed) {
      return <ReviewsAllReplied onSeeAll={() => filters.setReply('all')} />;
    }
    return (
      <ReviewsTabEmpty
        tab={filters.reply}
        narrowed={filters.isNarrowed}
        onClear={filters.clearAll}
      />
    );
  };

  return (
    <QueryState isLoading={isLoading} error={error} loadingFallback={<ReviewsSkeleton />}>
      {isEmpty ? (
        <ReviewsFirstRun />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 2.5, lg: 3 },
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '300px minmax(0, 1fr)' },
            alignItems: 'start',
          }}
        >
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: RAIL_STICKY_TOP }, minWidth: 0 }}>
            <RatingRail
              average={average}
              publishedCount={publishedCount}
              bands={bands}
              stats={stats}
              star={filters.star}
              onSelectStar={filters.toggleStar}
            />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <ReviewsToolbar counts={counts} filters={filters} />
            {renderList()}
          </Box>
        </Box>
      )}
    </QueryState>
  );
}
