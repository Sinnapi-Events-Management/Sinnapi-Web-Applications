/**
 * Ready-made opening lines for a reply, picked by the client's score
 * (user's choice, 2026-12-20).
 *
 * WHY. Many vendors never answered because a blank box is the hardest part of
 * writing, and an unanswered 2★ review is the most expensive thing on a
 * profile. A starter is a tap that puts a sensible sentence in the box. The
 * vendor can change it before saving, because a reply a client can tell was
 * pasted is worse than none.
 *
 * The lines are short and plain, in the words a vendor would say on WhatsApp.
 * The happy ones thank and invite back; the unhappy ones apologise and move the
 * conversation somewhere private, never argue in public.
 */

export type ReplyStarter = { label: string; text: string };

/** First name only, and nothing when the name is the generic fallback. */
function greet(name: string | null | undefined): string {
  const first = name?.trim().split(/\s+/)[0];
  return first && first !== 'Client' ? `, ${first}` : '';
}

export function replyStartersFor(
  rating: number | null | undefined,
  clientName?: string | null,
): ReplyStarter[] {
  const n = greet(clientName);

  if ((rating ?? 0) >= 4) {
    return [
      {
        label: 'Thank you',
        text: `Thank you${n}! It was a joy working with you. We hope to serve you again.`,
      },
      {
        label: 'Please recommend us',
        text: `Thank you for the kind words${n}. Please tell your friends and family about us.`,
      },
      {
        label: 'See you again',
        text: `We are so happy you enjoyed it${n}. You are always welcome back!`,
      },
    ];
  }

  if (rating === 3) {
    return [
      {
        label: 'Thanks, we will improve',
        text: `Thank you for your feedback${n}. We are glad you chose us, and we will work to do even better next time.`,
      },
      {
        label: 'Tell us more',
        text: `Thank you${n}. We would love to hear what we can do better. Please send us a message.`,
      },
    ];
  }

  return [
    {
      label: 'We are sorry',
      text: `We are sorry we fell short${n}. Thank you for telling us. Please message us so we can make it right.`,
    },
    {
      label: 'We are fixing it',
      text: `Thank you for your honest feedback${n}. We have spoken with our team and we are working to fix this.`,
    },
  ];
}
