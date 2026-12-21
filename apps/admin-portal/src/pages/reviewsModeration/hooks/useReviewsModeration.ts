import { useToast } from '@sinnapi/ui';
import { useUrlTab } from '@sinnapi/ui/router';
import { REVIEW_TABS, TAB_LABEL, type ReviewFilter } from '../schema';
import { useReviewQueueCounts } from './reviewsModerationApi';

/** Tabs with live counts (kept in the URL), and the toast a decision raises. */
export function useReviewsModeration() {
  const { tab, setTab } = useUrlTab<ReviewFilter>(REVIEW_TABS);
  const counts = useReviewQueueCounts();
  const toast = useToast();

  const c = counts.data;
  const tabs = REVIEW_TABS.map((value) => ({
    value,
    label: c && c[value] ? `${TAB_LABEL[value]} (${c[value].toLocaleString()})` : TAB_LABEL[value],
  }));

  return {
    tab,
    setTab,
    tabs,
    toast: toast.toast,
    dismissToast: toast.dismiss,
    done: toast.success,
  };
}
