import {
  Box,
  Card,
  Divider,
  Stack,
  Tooltip,
  Typography,
  isPaymentRail,
  paymentRailSpec,
} from '@sinnapi/ui';
import { AppLink } from '@sinnapi/ui/router';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import { marketplaceCardSx, stretchedLinkSx } from '@/components/marketplace/schema/cardSx';
import type { MyEventBudgetModel, MyEventModel } from '@/lib/types';
import type { EventCardActions } from '../../hooks/useMyEvents';
import { countdown, isClosedStatus } from '../../schema';
import EventDateTile from '../atoms/EventDateTile';
import EventStatusBadge from '../atoms/EventStatusBadge';
import EventCountdown from '../atoms/EventCountdown';
import EventTermsTag from '../atoms/EventTermsTag';
import EventPlanningProgress from '../atoms/EventPlanningProgress';
import EventCover from './EventCover';
import EventCardMenu from './EventCardMenu';
import EventCoverQuickAdd from './EventCoverQuickAdd';
import EventBudgetRow from './EventBudgetRow';

type Props = {
  event: MyEventModel;
  budget: MyEventBudgetModel | undefined;
  budgetLoading?: boolean;
  /** `YYYY-MM-DD`, from the page, so every card counts down from the same day. */
  today: string;
  actions: EventCardActions;
};

/**
 * One posted event, read top to bottom in the order a client asks about it:
 * when is it (date tile, countdown), what is it (title, occasion, place), can
 * I still afford things (budget), and how far along am I (lines booked,
 * vendors, payment terms).
 *
 * A "stretched link": the title is the card's one anchor and its ::after
 * covers the card, so the whole surface opens the planner while the menu and
 * "Add cover" (lifted above it in the cover's corners) stay their own
 * buttons. Wrapping the card in a link would nest buttons inside it, which is
 * invalid HTML and swallows their clicks.
 */
export default function MyEventCard({ event, budget, budgetLoading, today, actions }: Props) {
  const closed = isClosedStatus(event.status);
  const occasion = event.event_type?.name ?? null;
  const rail = isPaymentRail(event.payment_type) ? event.payment_type : null;

  return (
    <Card variant="outlined" component="article" sx={marketplaceCardSx}>
      <EventCover
        coverUrl={event.cover_image_url}
        occasion={event.event_type?.key ?? occasion}
        muted={closed}
        topLeft={<EventDateTile date={event.event_date} />}
        topRight={
          <>
            <EventStatusBadge status={event.status} />
            <EventCardMenu event={event} actions={actions} />
          </>
        }
        bottomRight={
          !event.cover_image_url && !closed ? <EventCoverQuickAdd event={event} /> : undefined
        }
      />

      <Stack spacing={1.75} sx={{ p: { xs: 2, sm: 2.25 }, flex: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          {occasion && (
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ display: 'block', lineHeight: 1.6, letterSpacing: 0.8, fontWeight: 700 }}
              noWrap
            >
              {occasion}
            </Typography>
          )}
          <Typography
            variant="h6"
            component="h3"
            sx={{ lineHeight: 1.25, fontWeight: 700, display: 'flex' }}
          >
            <AppLink
              to={`/my-events/${event.id}`}
              color="text.primary"
              className="dv-card-link"
              sx={stretchedLinkSx}
              title={event.title}
            >
              {event.title}
            </AppLink>
          </Typography>

          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            useFlexGap
            flexWrap="wrap"
            sx={{ mt: 0.75, rowGap: 0.5 }}
          >
            <EventCountdown countdown={countdown(event.event_date, today)} />
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                minWidth: 0,
                color: 'text.secondary',
                fontSize: '0.8125rem',
              }}
            >
              <PlaceOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
              <Box
                component="span"
                sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {event.location || 'Location to be decided'}
              </Box>
            </Box>
          </Stack>
        </Box>

        <EventBudgetRow budget={budget} loading={budgetLoading} />

        <Box sx={{ mt: 'auto !important' }}>
          <Divider sx={{ mb: 1.5 }} />
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{ minWidth: 0 }}
          >
            <EventPlanningProgress budget={budget} loading={budgetLoading} />
            {/* Above the stretched link so the tooltip can be hovered. */}
            <Box sx={{ position: 'relative', zIndex: 2, flexShrink: 0 }}>
              <Tooltip
                title={
                  rail
                    ? paymentRailSpec(rail).tagline
                    : 'Set terms once from the ••• menu and every booking here will use them'
                }
              >
                <EventTermsTag paymentType={event.payment_type} quiet />
              </Tooltip>
            </Box>
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
}
