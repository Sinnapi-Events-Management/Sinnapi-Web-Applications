import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '@/auth/ProtectedRoute';
import { VendorProvider } from '@/vendor/VendorProvider';
import OnboardingGate from '@/vendor/OnboardingGate';
import AppShell from '@/components/shell/AppShell';
import { LogoGateProvider } from '@/components/businessLogo';

import SignIn from '@/pages/auth/signIn';
import ForgotPassword from '@/pages/auth/forgotPassword';
import ResetPassword from '@/pages/auth/resetPassword';
import AuthCallback from '@/pages/auth/authCallback';
import ChangePassword from '@/pages/auth/changePassword';
import Terms from '@/pages/terms';
import VendorTerms from '@/pages/vendorTerms';
import EscrowPolicy from '@/pages/escrowPolicy';
import Privacy from '@/pages/privacy';

import Dashboard from '@/pages/dashboard';
import Posts from '@/pages/posts';
import PostDetail from '@/pages/postDetail';
import PostAuthor from '@/pages/postAuthor';
import Onboarding from '@/pages/onboarding';
import GettingStarted from '@/pages/gettingStarted';
import Subscription from '@/pages/subscription';
import PaymentReturn from '@/pages/paymentReturn';
import Profile from '@/pages/profile';
import Services from '@/pages/services';
import Portfolio from '@/pages/portfolio';
import Calendar from '@/pages/calendar';
import Bookings from '@/pages/bookings';
import BookingDetail from '@/pages/bookingDetail';
import Quotations from '@/pages/quotations';
import QuotationDetail from '@/pages/quotationDetail';
import PublicEvents from '@/pages/publicEvents';
import PublicEventDetail from '@/pages/publicEventDetail';
import Escrow from '@/pages/escrow';
import Payouts from '@/pages/payouts';
import Documents from '@/pages/documents';
import InvoiceEditor from '@/pages/invoiceEditor';
import InvoiceDetail from '@/pages/invoiceDetail';
import ReceiptEditor from '@/pages/receiptEditor';
import ReceiptDetail from '@/pages/receiptDetail';
import Offers from '@/pages/offers';
import Reviews from '@/pages/reviews';
import Analytics from '@/pages/analytics';
import Messages from '@/pages/messages';
import Notifications from '@/pages/notifications';
import Settings from '@/pages/settings';
import NotFound from '@/pages/notFound';

export default function App() {
  return (
    <>
      <Routes>
        {/* No /sign-up: the `vendor` role is granted only when an application is
          approved (`approve_vendor`), so a self-registered account could never
          get past this portal's gate. Prospective vendors go to the public
          application form — see the sign-in screen's footer link. */}
        <Route path="/sign-in" element={<SignIn />} />
        {/* Public for the same reason as the reset screen below: somebody who
          cannot sign in has no session to prove anything with. The form is
          CAPTCHA-gated instead, and `send-password-reset` answers identically
          whether or not the address has an account. */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        {/* Where `send-password-reset` lands a vendor. Public: the recovery link
          IS the credential, so requiring a session first would be circular. */}
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/vendor-terms" element={<VendorTerms />} />
        <Route path="/escrow-policy" element={<EscrowPolicy />} />
        <Route path="/privacy" element={<Privacy />} />

        {/* Requires a session but sits outside the vendor shell: the forced
          password change must be reachable before VendorProvider loads a
          vendor record the applicant may not have finished onboarding yet. */}
        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <VendorProvider>
                {/* The public application collects six fields, so an approved
                    vendor arrives with no category, city, bio, price, coverage
                    or photo. This holds them on the setup wizard until their
                    listing is something a client could actually find. */}
                <OnboardingGate>
                  {/* Asks for the business logo the moment a document is sent
                      without one — see `useLogoGate`. */}
                  <LogoGateProvider>
                    <AppShell />
                  </LogoGateProvider>
                </OnboardingGate>
              </VendorProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          {/* Same paths as the client portal, so shared links read alike. */}
          <Route path="/posts" element={<Posts />} />
          <Route path="/posts/sinnapi" element={<PostAuthor kind="sinnapi" />} />
          <Route path="/posts/people/:id" element={<PostAuthor kind="person" />} />
          <Route path="/posts/businesses/:id" element={<PostAuthor kind="vendor" />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/getting-started" element={<GettingStarted />} />
          <Route path="/subscription" element={<Subscription />} />
          {/* Where Pesapal sends the browser after a subscription checkout
              (create-payment passes VENDOR_PORTAL_URL + this path as the
              order's callback). Reads our own payment row; trusts nothing on
              the query string about the outcome. */}
          <Route path="/payments/return" element={<PaymentReturn />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/services" element={<Services />} />
          <Route path="/photos" element={<Portfolio />} />
          {/* "Portfolio" until vendors told us the word meant nothing to them.
              The old path is in sidebars people bookmarked and in the links we
              have already emailed, so it keeps resolving. */}
          <Route path="/portfolio" element={<Navigate to="/photos" replace />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/bookings/:id" element={<BookingDetail />} />
          <Route path="/quotations" element={<Quotations />} />
          <Route path="/quotations/:id" element={<QuotationDetail />} />
          <Route path="/packages" element={<Navigate to="/services" replace />} />
          {/* The page was called "Templates" until packages carried a price.
              Vendors have the old path bookmarked and linked from email. */}
          <Route path="/templates" element={<Navigate to="/services" replace />} />
          <Route path="/public-events" element={<PublicEvents />} />
          <Route path="/public-events/:id" element={<PublicEventDetail />} />
          <Route path="/escrow" element={<Escrow />} />
          <Route path="/payouts" element={<Payouts />} />
          {/* Invoices & receipts. `/invoices` holds all three tabs (invoices,
              receipts, saved clients); `new` routes sit above `:id` so the
              literal segment wins. */}
          <Route path="/invoices" element={<Documents />} />
          <Route path="/invoices/new" element={<InvoiceEditor />} />
          <Route path="/invoices/:id" element={<InvoiceDetail />} />
          <Route path="/invoices/:id/edit" element={<InvoiceEditor />} />
          <Route path="/receipts" element={<Navigate to="/invoices?tab=receipts" replace />} />
          <Route path="/receipts/new" element={<ReceiptEditor />} />
          <Route path="/receipts/:id" element={<ReceiptDetail />} />
          {/* Discounts + Promotions became one Offers page (2026-11-17). */}
          <Route path="/offers" element={<Offers />} />
          <Route path="/discounts" element={<Navigate to="/offers" replace />} />
          <Route path="/promotions" element={<Navigate to="/offers?tab=sales" replace />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/messages" element={<Messages />} />
          {/* The inbox renders the open thread itself — master–detail on
              desktop, a full-height drawer on mobile — so a deep link lands in
              the list rather than on a detached page with no way back. */}
          <Route path="/messages/:conversationId" element={<Messages />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
