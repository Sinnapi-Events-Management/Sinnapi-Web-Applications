import {
  Box,
  Button,
  Card,
  Divider,
  Skeleton,
  Stack,
  StatusChip,
  Typography,
  formatRate,
  type QuotationAdvanceSplit,
  type QuotationPaymentState,
  type QuotationPricing,
} from '@sinnapi/ui';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import { formatDate, formatMoney } from '@/lib/config';
import { formatTimeWindow } from '@/pages/bookingDetail/utils/timeWindow';
import type { QuotationBookingModel, QuotationDetailModel } from '@/lib/types';
import type { QuoteNextStep } from '../../utils/quoteNextStep';
import NextStepButton from '../molecules/NextStepButton';

type Props = {
  quotation: QuotationDetailModel;
  pricing: QuotationPricing;
  advance: QuotationAdvanceSplit;
  isLapsed: boolean;
  booking: QuotationBookingModel | null;
  isBookingLoading: boolean;
  payment: QuotationPaymentState;
  next: QuoteNextStep;
  onPrimary: () => void;
  onWithdraw: () => void;
  isBusy: boolean;
};

const TONE_DOT: Record<QuoteNextStep['tone'], string> = {
  todo: 'secondary.main',
  waiting: 'info.main',
  ok: 'success.main',
  stopped: 'error.main',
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
 * The vendor's price, how it reaches them, and what to do now. Sticky in the
 * right rail on desktop; first under the hero on a phone.
 *
 * It absorbs the old full-width "What to do now" card (user's choice,
 * 2026-12-20): the overline, the one-sentence state and the main button
 * (Price this request / Update the quote / Review the order / Open the
 * booking), plus Withdraw. The client's own words that card quoted now sit at
 * the top of the main column, where there is room for prose.
 *
 * The figures are the vendor's: the amount the client pays, and the advance
 * and balance as money coming IN, in the wording approved on 2026-11-17. Never
 * escrow's gross amount, which includes Sinnapi's fee.
 *
 * The main button is hidden below `md`, where the always-on phone bar carries
 * it. Withdraw stays here on every size and never goes in that bar.
 */
export default function QuotationSummaryCard({
  quotation: q,
  pricing,
  advance,
  isLapsed,
  booking,
  isBookingLoading,
  payment,
  next,
  onPrimary,
  onWithdraw,
  isBusy,
}: Props) {
  // `isPriced` only means line items exist. An accepted quote can still total
  // zero, and a zero must never read as a real price.
  const hasPrice = pricing.isPriced && pricing.total > 0;
  const showSplit = hasPrice && advance.hasTerms;
  const daysBefore = q.advance_release_days_before;
  const isOpen = !['declined', 'voided'].includes(q.status);
  const waitingOnBooking = q.status === 'accepted' && isBookingLoading;

  return (
    <Card variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
      {/* ── The money ─────────────────────────────────────────────────── */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>
          Your price
        </Typography>
        {q.valid_until && isOpen && q.status !== 'accepted' && hasPrice && (
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1,
              py: 0.25,
              borderRadius: 999,
              bgcolor: 'action.hover',
              typography: 'caption',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            <Box
              aria-hidden
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: isLapsed ? 'warning.main' : 'success.main',
              }}
            />
            {isLapsed ? 'Expired' : 'Valid until'} {formatDate(q.valid_until)}
          </Box>
        )}
      </Stack>

      <Typography
        variant="h4"
        component="p"
        fontWeight={700}
        color={hasPrice ? 'text.primary' : 'text.secondary'}
        sx={{
          mt: 0.5,
          fontSize: { xs: '1.5rem', sm: '1.875rem' },
          lineHeight: 1.15,
          fontVariantNumeric: 'lining-nums tabular-nums',
          overflowWrap: 'anywhere',
        }}
      >
        {hasPrice ? formatMoney(pricing.total, pricing.currency) : 'Not priced yet'}
      </Typography>

      {/* ── How it reaches you ────────────────────────────────────────── */}
      {showSplit && (
        <Stack
          spacing={1.25}
          sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}
          aria-label="How you get paid"
        >
          {advance.hasAdvance ? (
            <>
              <SplitRow
                label={`Your advance (${formatRate(advance.rate)})`}
                amount={formatMoney(advance.advance, pricing.currency)}
                hint={
                  daysBefore != null && daysBefore > 0
                    ? `Paid out to you ${daysBefore} days before the event, once the booking is funded.`
                    : 'Paid out to you as soon as the client funds the booking.'
                }
              />
              <SplitRow
                label="Held until delivery"
                amount={formatMoney(advance.balance, pricing.currency)}
                hint="Released after the client confirms the service was delivered."
              />
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No advance. The full amount stays in escrow until the client confirms the service was
              delivered, and is paid out to you then.
            </Typography>
          )}
        </Stack>
      )}

      <Divider sx={{ my: 2 }} />

      {/* ── What to do now ────────────────────────────────────────────── */}
      {waitingOnBooking ? (
        <Stack spacing={1}>
          <Skeleton width="50%" />
          <Skeleton />
          <Skeleton variant="rounded" height={44} sx={{ display: { xs: 'none', md: 'block' } }} />
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          <Box role="status">
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ lineHeight: 1.4, display: 'block' }}
            >
              {next.tone === 'todo' ? 'What to do now' : 'Where things stand'}
            </Typography>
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
              <Typography
                variant="subtitle1"
                component="h2"
                fontWeight={700}
                sx={{ lineHeight: 1.3 }}
              >
                {next.title}
              </Typography>
            </Stack>
            {next.body && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {next.body}
              </Typography>
            )}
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
              <NextStepButton primary={next.primary} onClick={onPrimary} />
            </Box>
          )}

          {next.showWithdraw && (
            <Button
              variant="outlined"
              color="inherit"
              onClick={onWithdraw}
              disabled={isBusy}
              sx={{ minHeight: 44 }}
            >
              Withdraw this quote
            </Button>
          )}
        </Stack>
      )}

      {/* Not for a booking paid directly: Sinnapi never holds that money. */}
      {hasPrice && isOpen && payment !== 'direct' && (
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: 2 }}>
          <AccountBalanceOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', mt: '2px' }} />
          <Typography variant="caption" color="text.secondary">
            When the client pays through Sinnapi, we hold the money and pay it to you as agreed.
            Commission and processing fees are taken off first.
          </Typography>
        </Stack>
      )}
    </Card>
  );
}
