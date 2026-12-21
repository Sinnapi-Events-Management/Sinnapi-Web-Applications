import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { MESSAGING_KEYS } from '@/hooks/queries';
import { useConversationViews } from '@/hooks/messaging/useConversationViews';
import { useMessagingSync } from '@/hooks/messaging/useMessagingSync';
import { useThreadControls } from '@/hooks/messaging/useThreadControls';
import { explainStartError } from '@/hooks/messaging/useStartConversation';
import type { SupportTopic } from '../schema/support';

/**
 * The support page while client↔vendor messaging is off (user's choice,
 * 2026-12-20): the client's one thread with Sinnapi, opened straight away.
 *
 * NO THREAD IS CREATED BY LOOKING. A client who has never written sees the
 * welcome and the message box; `get_or_create_client_support_conversation`
 * runs on their first Send, so Sinnapi's queue never fills with empty threads
 * from people who only opened the page.
 */
export function useSupportChat() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { conversations, isLoading, error } = useConversationViews();
  const controls = useThreadControls();

  // One per client (the RPC matches on the caller's own participation).
  const support = useMemo(
    () => conversations.find((c) => c.type === 'client_admin') ?? null,
    [conversations],
  );

  // `/messages/:id` from a notification or an old link: this page has only the
  // one thread, so any other id falls back to the plain URL.
  useEffect(() => {
    if (isLoading || !conversationId) return;
    if (conversationId !== support?.id) navigate('/messages', { replace: true });
  }, [conversationId, isLoading, navigate, support?.id]);

  // Re-arm the read receipt once each time the page opens the thread.
  // `resetMark` is stable; `controls` itself is a new object every render, so
  // depending on it would re-arm on every render and re-send the receipt.
  const { resetMark } = controls;
  useEffect(() => {
    if (support?.id) resetMark(support.id);
  }, [resetMark, support?.id]);

  useMessagingSync(support?.id ?? null, {
    conversationIds: support ? [support.id] : [],
    enabled: !!support,
  });

  // ---- quick topics start the message ----
  const [prefill, setPrefill] = useState<{ text: string; key: number } | null>(null);
  const pickTopic = useCallback(
    (topic: SupportTopic) => setPrefill((p) => ({ text: topic.starter, key: (p?.key ?? 0) + 1 })),
    [],
  );

  /**
   * The first message: open (create) the thread, then send into it. Throws a
   * plain sentence on failure, which the composer shows while keeping the
   * draft. Resolves once the inbox has refetched, so the welcome pane hands
   * over to the real thread without a blank moment.
   */
  const sendFirst = useCallback(
    async (body: string) => {
      const { data: id, error: openError } = await supabase.rpc(
        'get_or_create_client_support_conversation',
      );
      if (openError || !id) throw new Error(explainStartError(openError?.message));

      const { error: sendError } = await supabase.rpc('send_message', {
        p_conversation_id: id as string,
        p_body: body,
        p_attachments: [],
      });
      if (sendError) throw new Error('Your message could not be sent. Please try again.');

      await Promise.all([
        qc.invalidateQueries({ queryKey: MESSAGING_KEYS.conversations }),
        qc.invalidateQueries({ queryKey: MESSAGING_KEYS.unread }),
      ]);
    },
    [qc],
  );

  return { support, isLoading, error, prefill, pickTopic, sendFirst };
}
