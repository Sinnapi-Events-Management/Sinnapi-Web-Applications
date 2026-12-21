import { Box } from '@sinnapi/ui';
import { MARKETPLACE_GRID_SX } from '@/components/marketplace/schema/cardSx';
import MarketplaceCardSkeleton from '@/components/marketplace/atoms/MarketplaceCardSkeleton';
import type { MyEventBudgetModel, MyEventModel } from '@/lib/types';
import type { EventCardActions } from '../../hooks/useMyEvents';
import MyEventCard from '../molecules/MyEventCard';

type Props = {
  events: MyEventModel[];
  budgets?: Map<string, MyEventBudgetModel>;
  budgetsLoading?: boolean;
  today: string;
  actions: EventCardActions;
};

/**
 * The event cards. Columns follow the room the grid has (the marketplace
 * grid rule): one on a phone, two on a tablet, three or four on wide screens.
 * Empty handling belongs to the page.
 */
export default function MyEventsGrid({ events, budgets, budgetsLoading, today, actions }: Props) {
  return (
    <Box
      component="ul"
      sx={{ ...MARKETPLACE_GRID_SX, listStyle: 'none', p: 0, m: 0 }}
      aria-label="Your events"
    >
      {events.map((event) => (
        <Box component="li" key={event.id} sx={{ minWidth: 0 }}>
          <MyEventCard
            event={event}
            budget={budgets?.get(event.id)}
            budgetLoading={budgetsLoading}
            today={today}
            actions={actions}
          />
        </Box>
      ))}
    </Box>
  );
}

/** First paint: card-shaped placeholders so nothing jumps when the list lands. */
export function MyEventsGridSkeleton() {
  return (
    <Box sx={MARKETPLACE_GRID_SX} aria-busy="true" aria-label="Loading your events">
      {[0, 1, 2].map((i) => (
        <MarketplaceCardSkeleton key={i} />
      ))}
    </Box>
  );
}
