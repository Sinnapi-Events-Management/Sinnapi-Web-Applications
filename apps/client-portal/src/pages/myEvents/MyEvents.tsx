import { Button, PageTitle, QueryState, Stack } from '@sinnapi/ui';
import AddIcon from '@mui/icons-material/Add';
import { useMyEvents } from './hooks/useMyEvents';
import MyEventsSummary from './components/organisms/MyEventsSummary';
import MyEventsToolbar from './components/organisms/MyEventsToolbar';
import MyEventsGrid, { MyEventsGridSkeleton } from './components/organisms/MyEventsGrid';
import { MyEventsFirstRun, MyEventsTabEmpty } from './components/organisms/MyEventsEmpty';
import EventFormDrawer from './components/organisms/EventFormDrawer';
import EventLifecycleDialog from './components/organisms/EventLifecycleDialog';
import EventPaymentTermsDialog from './components/organisms/EventPaymentTermsDialog';

/**
 * My Events (redesigned 2026-12-20): a planning summary, Upcoming / Past /
 * Closed tabs with search and sort, and a grid of event cards. Every dialog a
 * card can open is mounted once, here.
 */
export default function MyEvents() {
  const page = useMyEvents();
  const { drawer, lifecycle, terms, view } = page;

  return (
    <>
      <PageTitle
        title="My Events"
        subtitle="Plan each occasion in one place: its budget, its vendors and its bookings."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={drawer.openCreate}>
            Post an event
          </Button>
        }
      />

      <QueryState
        isLoading={page.isLoading}
        error={page.error}
        loadingFallback={<MyEventsGridSkeleton />}
      >
        {!page.hasAny ? (
          <MyEventsFirstRun onCreate={drawer.openCreate} />
        ) : (
          <Stack spacing={{ xs: 2.5, md: 3 }}>
            <MyEventsSummary summary={page.summary} budgetsLoading={page.budgetsLoading} />
            <div>
              <MyEventsToolbar tabs={page.tabs} view={view} />
              {page.visible.length === 0 ? (
                <MyEventsTabEmpty
                  tab={view.tab}
                  searching={view.query !== ''}
                  onClearSearch={view.clearSearch}
                />
              ) : (
                <MyEventsGrid
                  events={page.visible}
                  budgets={page.budgets}
                  budgetsLoading={page.budgetsLoading}
                  today={page.today}
                  actions={page.actions}
                />
              )}
            </div>
          </Stack>
        )}
      </QueryState>

      {/* Outside QueryState on purpose: posting stays available while the list
          is still loading or has failed to load. */}
      <EventFormDrawer
        mode={drawer.mode}
        liveEvent={page.liveEditEvent}
        busy={drawer.busy}
        err={drawer.err}
        onClose={drawer.close}
        onSave={drawer.save}
      />

      <EventLifecycleDialog
        intent={lifecycle.intent}
        busy={lifecycle.busy}
        error={lifecycle.error}
        onConfirm={lifecycle.confirm}
        onCancel={lifecycle.cancel}
      />

      {terms.event && <EventPaymentTermsDialog event={terms.event} open onClose={terms.close} />}
    </>
  );
}
