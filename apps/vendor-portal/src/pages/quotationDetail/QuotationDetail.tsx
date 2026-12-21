import { Box, QueryState, QuotationActionDialog, Stack } from '@sinnapi/ui';
import { BackButton, EmptyState } from '@sinnapi/ui/router';
import QuotationBuilder from '@/components/quotation/QuotationBuilder';
import QuotationHero from './components/organisms/QuotationHero';
import QuotationSummaryCard from './components/organisms/QuotationSummaryCard';
import QuotationClientCard from './components/organisms/QuotationClientCard';
import QuotationClientWordsPanel from './components/organisms/QuotationClientWordsPanel';
import QuotationQuoteCard from './components/organisms/QuotationQuoteCard';
import PackageOrderCard from './components/organisms/PackageOrderCard';
import QuotationFactsCard from './components/organisms/QuotationFactsCard';
import QuotationActivityPanel from './components/organisms/QuotationActivityPanel';
import QuotationMobileActionBar from './components/organisms/QuotationMobileActionBar';
import MessagesSection from './components/organisms/MessagesSection';
import { QUOTATION_ACTIVITY_ANCHOR, useQuotationDetailPage } from './hooks/useQuotationDetailPage';

/**
 * Two columns only from `lg`. Breakpoints go by window width, but the portal
 * sidebar takes about 264px of it: at 900px a 340px rail left the main column
 * about 200px wide (seen in the browser check, 2026-12-20).
 */
/** Clears the portal's fixed top bar. */
const RAIL_STICKY_TOP = 88;

/**
 * One quotation as the vendor sees it (redesigned 2026-12-20, the same layout
 * as the client's page; user's answers).
 *
 * LAYOUT
 *   hero        the client, what for, when and where, and a stepper showing
 *               where it stands (Request → … → Paid → Done)
 *   main        the client's words → the package order (when one waits) →
 *               your quote → details → history / messages
 *   rail        summary (your price, how you get paid, what to do now) → client
 *
 * From `lg` the rail is a sticky right column. Below `lg` the rail becomes
 * `display: contents`, so its two cards become grid items that `order` places
 * around the main column: summary first, client last. The main button moves to
 * an always-on bar above the bottom nav.
 *
 * The builder and the withdraw confirmation are mounted here, once. Both the
 * summary card and the phone bar open them.
 *
 * Composition only: `useQuotationDetailPage` owns the reads, the gating and
 * the next step.
 */
export default function QuotationDetail() {
  const {
    quotationId,
    quotation,
    client,
    isClientLoading,
    event,
    items,
    pricing,
    advance,
    isLapsed,
    tab,
    setTab,
    feedback,
    actions,
    booking,
    payment,
    progress,
    next,
    builder,
    runPrimary,
    conversation,
    messageClient,
    pdf,
    isLoading,
    error,
  } = useQuotationDetailPage();

  const clientName = client?.full_name ?? 'the client';
  const isPackageOrder = quotation?.quote_origin === 'package' && quotation.status === 'requested';

  return (
    <QueryState isLoading={isLoading} error={error}>
      <Box sx={{ mb: 2 }}>
        <BackButton fallback="/quotations" />
      </Box>

      {!quotation || !next ? (
        <EmptyState
          title="Quotation not found"
          description="This quote request may have been removed."
          ctaLabel="Back to quotations"
          ctaHref="/quotations"
        />
      ) : (
        <>
          <QuotationHero
            quotation={quotation}
            client={client}
            event={event}
            pricing={pricing}
            pdf={pdf}
            progress={progress}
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
              <QuotationClientWordsPanel
                clientName={client?.full_name ?? 'the client'}
                requestDetails={quotation.request_details}
                feedback={feedback}
              />
              {isPackageOrder ? (
                <PackageOrderCard quotation={quotation} items={items} pricing={pricing} />
              ) : (
                <QuotationQuoteCard quotation={quotation} items={items} pricing={pricing} />
              )}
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
                    clientName={clientName}
                    clientId={quotation.client_id}
                    isLoading={conversation.isLoading}
                    isStarting={conversation.isStarting}
                    error={conversation.error}
                    onClearError={conversation.clearError}
                    onStart={() => void messageClient()}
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
                  isLapsed={isLapsed}
                  booking={booking.booking}
                  isBookingLoading={booking.isLoading}
                  payment={payment}
                  next={next}
                  onPrimary={runPrimary}
                  onWithdraw={() => actions.request('withdraw')}
                  isBusy={actions.isBusy}
                />
              </Box>
              <Box sx={{ order: { xs: 3, lg: 0 }, minWidth: 0 }}>
                <QuotationClientCard
                  client={client}
                  clientId={quotation.client_id}
                  isClientLoading={isClientLoading}
                  onMessageClient={() => void messageClient()}
                  isMessaging={conversation.isStarting}
                />
              </Box>
            </Box>
          </Box>

          <QuotationMobileActionBar
            next={next}
            pricing={pricing}
            onPrimary={runPrimary}
            hidden={builder.isOpen}
          />

          {builder.isOpen && (
            <QuotationBuilder
              open
              onClose={builder.close}
              quotationId={quotation.id}
              currency={quotation.currency ?? undefined}
              vendorId={quotation.vendor_id}
              requestedPackageId={quotation.template_id}
              requestedTierId={quotation.template_tier_id}
              initialValues={builder.prefill}
              clientRequest={quotation.request_details}
              clientName={clientName}
              title={builder.title}
            />
          )}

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
        </>
      )}
    </QueryState>
  );
}
