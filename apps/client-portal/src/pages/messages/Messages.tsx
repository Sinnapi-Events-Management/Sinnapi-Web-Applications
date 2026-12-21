import { PageTitle } from '@sinnapi/ui';
import { FEATURES } from '@sinnapi/utils/constants';
import SupportView from './components/organisms/SupportView';
import InboxView from './components/organisms/InboxView';

/**
 * The client's messages (redesigned 2026-12-20, user's choices).
 *
 * While client↔vendor messaging is switched off, the only conversation a
 * client can have is their one thread with Sinnapi, so the page IS that chat
 * (`SupportView`): open at once, with a help panel beside it. The old page
 * showed a list of one, status tabs and a count around it, and an empty
 * "Select a conversation" pane taking half the screen.
 *
 * Switch the flag on and the full inbox (`InboxView`) comes back, with the
 * shared list now drawn as one framed list with row lines.
 */
export default function Messages() {
  const inbox = FEATURES.clientVendorMessaging;

  return (
    <>
      <PageTitle
        title={inbox ? 'Messages' : 'Sinnapi support'}
        subtitle={
          inbox
            ? 'Chat with your vendors and the Sinnapi team.'
            : 'Questions about a payment, a booking or your account? Chat with our team here.'
        }
      />
      {inbox ? <InboxView /> : <SupportView />}
    </>
  );
}
