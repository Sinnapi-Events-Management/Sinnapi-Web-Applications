import { Box, PageTitle, QueryState, Stack } from '@sinnapi/ui';
import { ReviewComposerDialog } from '@sinnapi/ui/reviews';
import { useReviews } from './hooks/useReviews';
import ReviewsSummary from './components/organisms/ReviewsSummary';
import ReviewsToolbar from './components/organisms/ReviewsToolbar';
import ReviewsList, { ReviewsSkeleton } from './components/organisms/ReviewsList';
import {
  ReviewsAllCaughtUp,
  ReviewsDoneBanner,
  ReviewsFirstRun,
  ReviewsTabEmpty,
} from './components/organisms/ReviewsEmpty';

/**
 * My ratings (redesigned 2026-12-20, user's choices): a summary strip, then
 * To rate / Rated tabs with search and sort, over one column of cards.
 *
 * WHY A COLUMN. The old full-width cards put the vendor's name and the date
 * some 2,000px apart on a desktop monitor. The page is capped at a readable
 * width and centred, the same at every size, and the cards are designed for a
 * phone first.
 *
 * WHAT STAYED. Rating is still one tap on a big star, and the tap is the
 * write. The words are still optional, behind a button, in the one shared
 * `ReviewComposerDialog`. See the reviews kit for why both matter to the
 * clients who asked for them.
 *
 * Layout only. `useReviews` owns the read, the split, the view, the writes and
 * the composer.
 */
export default function Reviews() {
  const page = useReviews();
  const { view, editing, summary } = page;
  const searching = view.query !== '';

  const renderTab = () => {
    if (page.visible.length === 0) {
      if (view.tab === 'to-rate' && !searching) {
        return (
          <ReviewsAllCaughtUp ratedCount={summary.rated} onSeeRated={() => view.setTab('rated')} />
        );
      }
      return (
        <ReviewsTabEmpty tab={view.tab} searching={searching} onClearSearch={view.clearSearch} />
      );
    }
    return (
      <Stack spacing={1.5}>
        {/* The last waiting vendor was just rated: say so, without moving the rows. */}
        {view.tab === 'to-rate' && summary.toRate === 0 && !searching && <ReviewsDoneBanner />}
        <ReviewsList {...page} />
      </Stack>
    );
  };

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto', width: '100%' }}>
      <PageTitle title="My ratings" subtitle="Tap a star to rate a vendor you worked with." />

      <QueryState
        isLoading={page.isLoading}
        error={page.error}
        loadingFallback={<ReviewsSkeleton />}
      >
        {page.rows.length === 0 ? (
          <ReviewsFirstRun />
        ) : (
          <Stack spacing={{ xs: 2.5, md: 3 }}>
            <ReviewsSummary summary={summary} />
            <div>
              <ReviewsToolbar tabs={page.tabs} view={view} />
              {renderTab()}
            </div>
          </Stack>
        )}
      </QueryState>

      <ReviewComposerDialog
        open={editing != null}
        mode={editing?.review_id ? 'edit' : 'create'}
        vendorName={editing?.vendor_name}
        bookingReference={editing?.reference_no}
        initial={
          editing?.review_id
            ? {
                rating: editing.rating ?? 0,
                title: editing.review_title ?? '',
                body: editing.review_body ?? '',
              }
            : null
        }
        isBusy={page.isSaving}
        error={page.saveError}
        onSubmit={page.submit}
        onClose={page.close}
      />
    </Box>
  );
}
