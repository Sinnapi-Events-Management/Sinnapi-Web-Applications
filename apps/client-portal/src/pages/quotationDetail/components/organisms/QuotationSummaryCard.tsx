import {
  Box,
  Button,
  Card,
  Divider,
  Skeleton,
  Stack,
  StatusChip,
  Typography,
  formatAmount,
  formatRate,
  type QuotationAdvanceSplit,
  type QuotationPaymentState,
  type QuotationPricing,
} from '@sinnapi/ui';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import KpiFigure from '@/components/stats/KpiFigure';
import Pill from '@/components/stats/Pill';
import { formatDate } from '@/lib/config';
import { formatTimeWindow } from '@/lib/timeWindow';
import type { QuotationBookingModel, QuotationDetailModel, QuotationOfferModel } from '@/lib/types';
import type { NextStepTone, QuotationNextStep } from '../../hooks/useQuotationNextStep';
import NextStepButton from '../molecules/NextStepButton';

type Props = {
  quotation: QuotationDetailModel;
  pricing: QuotationPricing;
  advance: QuotationAdvanceSplit;
  offer: QuotationOfferModel | null;
  isLapsed: boolean;
  booking: QuotationBookingModel | null;
  payment: QuotationPaymentState;
  next: QuotationNextStep;
};

const TONE_DOT: Record<NextStepTone, string> = {
  action: 'secondary.main',
  waiting: 'info.main',
  warning: 'warning.main',
  done: 'success.main',
  closed: 'text.disabled',
};

function SplitRow({ label, amount, hint }: { label: string; amount: string; hint: string }) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="baseline">
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography
          variant="body2"
          fontWeight={600}
          sx={{ fontVariantNumeric: 'lining-nums tabular-nums', whiteSpace: 'nowrap' }}
        >
          {amount}
        </Typography>
      </Stack>
      <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.25 }}>
        {hint}
      </Typography>
    </Box>
  );
}

/**
 * What this quote costs, how it is paid, and the one thing to do next. It is
 * sticky in the right rail on desktop and comes first under the hero on a
 * phone.
 *
 * WHY ONE CARD. The old page spread this over four places: the total in the
 * hero, Accept in a bar above the tabs, Create booking in a second bar, and the
 * advance split on the Payment tab. A client deciding whether to accept had to
 * collect the price and the terms from different tabs before pressing the
 * button. Checkout and quote pages (Stripe, HubSpot) keep the total, the
 * deposit and the action together, with one line of reassurance under it.
 *
 * The leading button is hidden below `md`. There the sticky bottom bar carries
 * the same button, from the same `next`, and two identical buttons on one
 * screen read as two different actions. The quieter moves (Request changes,
 * Cancel quotation) stay here on every size and never go in the sticky bar.
 */
export default function QuotationSummaryCard({
  quotation,
  pricing,
  advance,
  offer,
  isLapsed,
  booking,
  payment,
  next,
}: Props) {
  const isClosed = next.tone === 'closed';
  // `isPriced` only means line items exist. An accepted quote can still total
  // zero, and a zero must never read as a real price.
  const hasPrice = pricing.isPriced && pricing.total > 0;
  const showSplit = hasPrice && advance.hasTerms;
  const daysBefore = quotation.advance_release_days_before;

  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
      {/* ── The money ─────────────────────────────────────────────────── */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>
          {hasPrice ? 'Quoted total' : 'Price'}
        </Typography>
        {/* The valid-until date stops mattering once the quote is accepted. */}
        {quotation.valid_until && !isClosed && quotation.status !== 'accepted' && (
          <Pill dot={isLapsed ? 'warning' : 'success'}>
            {isLapsed ? 'Expired' : 'Valid until'} {formatDate(quotation.valid_until)}
          </Pill>
        )}
      </Stack>

      <Box sx={{ mt: 0.5 }}>
        {hasPrice ? (
          <KpiFigure kind="money" currency={pricing.currency} amount={pricing.total} />
        ) : (
          // Never "UGX 0": an unpriced quote is not a free one.
          <Typography variant="h6" color="text.secondary" fontWeight={600}>
            {pricing.isPriced ? 'No price on this quote' : 'Awaiting the vendor\u2019s price'}
          </Typography>
        )}
      </Box>

      {offer && pricing.offerDiscount > 0 && (
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }}>
          <LocalOfferRoundedIcon sx={{ fontSize: 16, color: 'success.main' }} />
          <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 700 }}>
            {offer.status === 'redeemed' ? 'You saved' : 'You save'}{' '}
            {formatAmount(pricing.offerDiscount, pricing.currency)}
          </Typography>
        </Stack>
      )}

      {/* ── How it is paid ────────────────────────────────────────────── */}
      {showSplit && (
        <Stack
          spacing={1.25}
          sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}
          aria-label="Payment terms"
        >
          {advance.hasAdvance ? (
            <>
              <SplitRow
                label={`Pay up front (${formatRate(advance.rate)})`}
                amount={formatAmount(advance.advance, pricing.currency)}
                hint={
                  daysBefore != null && daysBefore > 0
                    ? `Released to the vendor ${daysBefore} days before your event.`
                    : 'Released to the vendor once the booking is paid.'
                }
              />
              <SplitRow
                label="Held until delivery"
                amount={formatAmount(advance.balance, pricing.currency)}
                hint="Released only after you confirm the work was done."
              />
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No advance. The full amount stays protected until you confirm the work was done.
            </Typography>
          )}
        </Stack>
      )}

      <Divider sx={{ my: 2 }} />

      {/* ── What to do next ───────────────────────────────────────────── */}
      {next.isLoading ? (
        <Stack spacing={1}>
          <Skeleton width="50%" />
          <Skeleton />
          <Skeleton variant="rounded" height={44} sx={{ display: { xs: 'none', md: 'block' } }} />
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          <Box role="status">
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                aria-hidden
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: TONE_DOT[next.tone],
                  flexShrink: 0,
                }}
              />
              <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>
                {next.headline}
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {next.body}
            </Typography>
          </Box>

          {booking && (
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              justifyContent="space-between"
              sx={{ p: 1.25, borderRadius: 2, border: 1, borderColor: 'divider', minWidth: 0 }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {booking.reference_no ?? 'Booking'}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="p">
                  {[
                    formatDate(booking.event_date),
                    formatTimeWindow(booking.start_time, booking.end_time),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
              </Box>
              <StatusChip status={booking.status} domain="booking" />
            </Stack>
          )}

          {next.primary && (
            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <NextStepButton primary={next.primary} disabled={next.isBusy} />
            </Box>
          )}

          {next.secondary.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              flexWrap="wrap"
              justifyContent={{ xs: 'stretch', sm: 'flex-start' }}
            >
              {next.secondary.map((spec) => (
                <Button
                  key={spec.action}
                  variant="outlined"
                  color={spec.tone === 'error' ? 'error' : 'inherit'}
                  disabled={next.isBusy}
                  onClick={() => next.onSecondary(spec.action)}
                  sx={{ flex: 1, whiteSpace: 'nowrap' }}
                >
                  {spec.label}
                </Button>
              ))}
            </Stack>
          )}
        </Stack>
      )}

      {/* ── Reassurance, next to the money ─────────────────────────────── */}
      {/* Not for a booking paid directly: Sinnapi never holds that money. */}
      {hasPrice && !isClosed && payment !== 'direct' && (
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: 2 }}>
          <LockOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', mt: '2px' }} />
          <Typography variant="caption" color="text.secondary">
            When you pay through Sinnapi, your money is held safely and only reaches the vendor as
            agreed.
          </Typography>
        </Stack>
      )}
    </Card>
  );
}
