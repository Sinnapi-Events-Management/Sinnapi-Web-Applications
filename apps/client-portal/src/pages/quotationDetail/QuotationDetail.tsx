import { Box, QueryState, QuotationActionDialog, Stack } from '@sinnapi/ui';
import { BackButton, EmptyState } from '@sinnapi/ui/router';
import QuotationHero from './components/organisms/QuotationHero';
import QuotationFeedbackBanner from './components/organisms/QuotationFeedbackBanner';
import QuotationSummaryCard from './components/organisms/QuotationSummaryCard';
import QuotationVendorCard from './components/organisms/QuotationVendorCard';
import QuotationItemsCard from './components/organisms/QuotationItemsCard';
import QuotationFactsCard from './components/organisms/QuotationFactsCard';
import QuotationActivityPanel from './components/organisms/QuotationActivityPanel';
import QuotationMobileActionBar from './components/organisms/QuotationMobileActionBar';
import MessagesSection from './components/organisms/MessagesSection';
import CreateBookingDialog from './components/organisms/CreateBookingDialog';
import PackageOrderStatusCallout from './components/molecules/PackageOrderStatusCallout';
import { QUOTATION_ACTIVITY_ANCHOR, useQuotationDetailPage } from './hooks/useQuotationDetailPage';

/**
 * Two columns only from `lg`. Breakpoints go by window width, but the portal
 * sidebar takes about 264px of it: at 900px a 340px rail left the main column
 * about 200px wide (seen in the browser check, 2026-12-20).
 */
/** Clears the portal's fixed top bar; matches the vendor profile's sticky rail. */
const RAIL_STICKY_TOP = 88;

/**
 * A single quotation as the client sees it (redesigned 2026-12-20: two columns,
 * a sticky summary and quiet cards, as the user chose).
 *
 * LAYOUT
 *   hero        which quote, from whom, and a stepper showing where it stands
 *   note        the last word on it (a revision or decline reason), when there is one
 *   main        what it covers → details → history / messages
 *   rail        summary (total, payment split, next step) → vendor
 *
 * From `lg` the rail is a sticky right column, so the price and the button stay
 * in view while the client reads the line items. Below `lg` it is one column,
 * and the rail's two cards split around the main content: the summary comes
 * straight after the hero (the price and what to do are the first things
 * wanted) and the vendor card last. Below `md` the leading button also moves to a sticky
 * bottom bar.
 *
 * The split works by making the rail `display: contents` on small screens, so
 * its two cards become grid items in their own right and `order` places them.
 * One tree, no duplicated components per breakpoint.
 *
 * Both dialogs are mounted here. "Accept" and "Create booking" are opened from
 * the summary card or the sticky bar, and `?book=1` from the quotations list
 * opens the booking dialog with nothing else on screen.
 *
 * This file is composition only: `useQuotationDetailPage` owns the reads,
 * every derived figure, the gating and the next step.
 */
export default function QuotationDetail() {
  const {
    quotationId,
    quotation,
    vendor,
    vendorContact,
    isVendorContactLoading,
    event,
    items,
    pricing,
    offer,
    advance,
    isLapsed,
    tab,
    setTab,
    feedback,
    actions,
    booking,
    next,
    progress,
    payment,
    conversation,
    messageVendor,
    pdf,
    isLoading,
    error,
  } = useQuotationDetailPage();

  return (
    <QueryState isLoading={isLoading} error={error}>
      <Box sx={{ mb: 2 }}>
        <BackButton fallback="/quotations" />
      </Box>

      {!quotation ? (
        <EmptyState
          title="Quotation not found"
          description="This quote may have been removed."
          ctaLabel="Back to quotations"
          ctaHref="/quotations"
        />
      ) : (
        <>
          <QuotationHero
            quotation={quotation}
            vendor={vendor}
            event={event}
            pdf={pdf}
            progress={progress}
          />

          <QuotationFeedbackBanner
            feedback={feedback}
            onMessageVendor={() => void messageVendor()}
            isStarting={conversation.isStarting}
          />

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                lg: 'minmax(0, 1fr) 340px',
                xl: 'minmax(0, 1fr) 380px',
              },
              columnGap: 3,
              rowGap: { xs: 2, lg: 3 },
              alignItems: 'start',
            }}
          >
            {/* ── Main column ─────────────────────────────────────────── */}
            <Stack spacing={{ xs: 2, lg: 3 }} sx={{ order: { xs: 2, lg: 0 }, minWidth: 0 }}>
              <PackageOrderStatusCallout
                quotation={quotation}
                vendorName={vendor?.business_name ?? null}
                bookingStage={booking.stage}
              />
              <QuotationItemsCard items={items} pricing={pricing} offer={offer} />
              <QuotationFactsCard quotation={quotation} event={event} />
              <QuotationActivityPanel
                id={QUOTATION_ACTIVITY_ANCHOR}
                quotationId={quotationId}
                status={quotation.status}
                tab={tab}
                onTabChange={setTab}
                unreadCount={conversation.unreadCount}
                messages={
                  <MessagesSection
                    conversation={conversation.conversation}
                    vendorName={vendor?.business_name ?? 'the vendor'}
                    vendorId={quotation.vendor_id}
                    isLoading={conversation.isLoading}
                    isStarting={conversation.isStarting}
                    error={conversation.error}
                    onClearError={conversation.clearError}
                    onStart={() => void messageVendor()}
                  />
                }
              />
            </Stack>

            {/* ── Right rail (sticky from lg; dissolved into the grid below) ── */}
            <Box
              component="aside"
              aria-label="Quote summary"
              sx={{
                display: { xs: 'contents', lg: 'flex' },
                flexDirection: 'column',
                gap: 3,
                position: { lg: 'sticky' },
                top: { lg: RAIL_STICKY_TOP },
                minWidth: 0,
              }}
            >
              <Box sx={{ order: { xs: 1, lg: 0 }, minWidth: 0 }}>
                <QuotationSummaryCard
                  quotation={quotation}
                  pricing={pricing}
                  advance={advance}
                  offer={offer}
                  isLapsed={isLapsed}
                  booking={booking.booking}
                  payment={payment}
                  next={next}
                />
              </Box>
              <Box sx={{ order: { xs: 3, lg: 0 }, minWidth: 0 }}>
                <QuotationVendorCard
                  vendor={vendor}
                  vendorId={quotation.vendor_id}
                  vendorContact={vendorContact}
                  isVendorContactLoading={isVendorContactLoading}
                  onMessageVendor={() => void messageVendor()}
                  isMessaging={conversation.isStarting}
                />
              </Box>
            </Box>
          </Box>

          <QuotationMobileActionBar next={next} pricing={pricing} />

          {/* Confirmation for Accept / Request changes / Cancel. */}
          <QuotationActionDialog
            action={actions.pending}
            reference={quotation.reference_no}
            reason={actions.reason}
            onReasonChange={actions.setReason}
            busy={actions.isBusy}
            error={actions.error}
            onConfirm={actions.confirm}
            onCancel={actions.cancel}
          />

          <CreateBookingDialog
            quotation={quotation}
            vendor={vendor}
            event={event}
            pricing={pricing}
            offer={offer}
            open={booking.isDialogOpen}
            onClose={booking.closeDialog}
          />
        </>
      )}
    </QueryState>
  );
}
