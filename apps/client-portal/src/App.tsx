import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '@/auth/ProtectedRoute';
import AppShell from '@/components/shell/AppShell';

import SignIn from '@/pages/auth/signIn';
import SignUp from '@/pages/auth/signUp';
import ForgotPassword from '@/pages/auth/forgotPassword';
import ResetPassword from '@/pages/auth/resetPassword';
import AuthCallback from '@/pages/auth/authCallback';
import Terms from '@/pages/terms';
import EscrowPolicy from '@/pages/escrowPolicy';
import Privacy from '@/pages/privacy';

import Posts from '@/pages/posts';
import PostDetail from '@/pages/postDetail';
import PostAuthor from '@/pages/postAuthor';
import Dashboard from '@/pages/dashboard';
import Discover from '@/pages/discover';
import Offers from '@/pages/offers';
import VendorDetail from '@/pages/vendorDetail';
import Bookings from '@/pages/bookings';
import BookingDetail from '@/pages/bookingDetail';
import Quotations from '@/pages/quotations';
import CompareQuotes from '@/pages/compareQuotes';
import QuotationDetail from '@/pages/quotationDetail';
import MyEvents from '@/pages/myEvents';
import EventDetail from '@/pages/eventDetail';
import Messages from '@/pages/messages';
import Payments from '@/pages/payments';
import Documents from '@/pages/documents';
import InvoiceDetail from '@/pages/invoiceDetail';
import ReceiptDetail from '@/pages/receiptDetail';
import PaymentReturn from '@/pages/paymentReturn';
import Escrow from '@/pages/escrow';
import Reviews from '@/pages/reviews';
import Notifications from '@/pages/notifications';
import Profile from '@/pages/profile';
import Settings from '@/pages/settings';
import NotFound from '@/pages/notFound';

export default function App() {
  return (
    <>
      <Routes>
        {/* Public auth routes */}
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        {/* Where `send-password-reset` lands a client. Public: the recovery
            link is the only credential someone locked out has. */}
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/escrow-policy" element={<EscrowPolicy />} />
        <Route path="/privacy" element={<Privacy />} />

        {/* Protected app shell */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          {/* Clients land on the feed (posts phase 4); the dashboard is one
              click away in the nav. */}
          <Route index element={<Navigate to="/posts" replace />} />
          <Route path="/posts" element={<Posts />} />
          <Route path="/posts/sinnapi" element={<PostAuthor kind="sinnapi" />} />
          <Route path="/posts/people/:id" element={<PostAuthor kind="person" />} />
          <Route path="/posts/businesses/:id" element={<PostAuthor kind="vendor" />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/discover/vendors/:slug" element={<VendorDetail />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/bookings/:id" element={<BookingDetail />} />
          <Route path="/quotations" element={<Quotations />} />
          <Route path="/quotations/compare" element={<CompareQuotes />} />
          <Route path="/quotations/:id" element={<QuotationDetail />} />
          <Route path="/my-events" element={<MyEvents />} />
          <Route path="/my-events/:id" element={<EventDetail />} />
          <Route path="/messages" element={<Messages />} />
          {/* The inbox renders the open thread itself — master–detail on
              desktop, a full-height drawer on mobile — so a deep link lands in
              the list rather than on a detached page with no way back. */}
          <Route path="/messages/:conversationId" element={<Messages />} />
          <Route path="/payments" element={<Payments />} />
          {/* Invoices and receipts vendors have sent this client (read-only).
              `/invoices` carries both tabs; `?tab=receipts` opens the second. */}
          <Route path="/invoices" element={<Documents />} />
          <Route path="/invoices/:id" element={<InvoiceDetail />} />
          <Route path="/receipts/:id" element={<ReceiptDetail />} />
          {/* Where Pesapal sends the browser back after a hosted checkout
              (PESAPAL_CALLBACK_URL). Inside the shell on purpose: a session
              that lapsed during checkout goes through sign-in and returns
              here with the query string intact. */}
          <Route path="/payments/return" element={<PaymentReturn />} />
          <Route path="/escrow" element={<Escrow />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
