import { Box, PageTitle, Tab, Tabs, Toast } from '@sinnapi/ui';
import { useReviewsModeration } from './hooks/useReviewsModeration';
import { TAB_EMPTY } from './schema';
import ReviewQueue from './components/organisms/ReviewQueue';

/**
 * Review moderation (redesigned 2026-12-20, user's choices).
 *
 * Vendors report reviews of their own business; each reported review waits
 * on the Reported tab, oldest report first. Hidden and Removed hold what was
 * taken off profiles (both can be restored), and All reviews lets a moderator
 * find and act on any review, reported or not. Every decision is one
 * `moderate_review` call: it closes all open reports, records who and why,
 * and tells the client and the reporting vendor.
 *
 * Before this the page read a table nothing in the product could write to,
 * so it always said "No reported reviews"; and Remove was two separate
 * browser writes with no record of who did it.
 */
export default function ReviewsModeration() {
  const m = useReviewsModeration();

  return (
    <>
      <PageTitle
        title="Review moderation"
        subtitle="Reviews vendors reported, and every review on Sinnapi. Hide or remove with a note the client reads; restore any time."
      />
      <Tabs
        value={m.tab}
        onChange={(_, v) => m.setTab(v)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Review queues"
        textColor="inherit"
        TabIndicatorProps={{ sx: { bgcolor: 'secondary.dark', height: 3 } }}
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}
      >
        {m.tabs.map((t) => (
          <Tab
            key={t.value}
            value={t.value}
            label={t.label}
            sx={{ minHeight: 48, fontWeight: 700, textTransform: 'none', fontSize: '1.05rem' }}
          />
        ))}
      </Tabs>

      <Box role="tabpanel" aria-label={m.tabs.find((t) => t.value === m.tab)?.label}>
        <ReviewQueue key={m.tab} filter={m.tab} empty={TAB_EMPTY[m.tab]} onDecided={m.done} />
      </Box>

      <Toast toast={m.toast} onClose={m.dismissToast} />
    </>
  );
}
