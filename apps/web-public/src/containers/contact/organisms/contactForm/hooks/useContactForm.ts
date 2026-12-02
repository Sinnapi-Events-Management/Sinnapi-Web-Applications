'use client';
import { useState } from 'react';
import { z } from 'zod';
import { phoneProblem } from '@sinnapi/ui/phone';
import { useCaptcha } from '@sinnapi/ui/forms';
import { createAnonClient } from '@/lib/supabase/anon';
import { INQUIRY_TYPES } from '../data/inquiryTypes';

export const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().email('Enter a valid email'),
  // Optional, but if supplied must be a valid international number — the same
  // rule as every Sinnapi phone field.
  phone: z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      const problem = phoneProblem(v);
      if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem });
    })
    .optional(),
  inquiryType: z.enum(INQUIRY_TYPES, { errorMap: () => ({ message: 'Choose a topic' }) }),
  message: z.string().min(10, 'Tell us a little more (10+ characters)'),
});

export type ContactValues = z.infer<typeof contactSchema>;

type Status = 'idle' | 'submitting' | 'error';

/** Why a send failed, so the form can say something useful. */
export type ContactFailure = 'captcha' | 'tooMany' | 'generic';

/**
 * Sends a validated enquiry to the `contact-enquiry` Edge Function, which
 * stores it and emails the team inbox (Reply-To = the visitor) plus a receipt.
 * Resolves to null on success, or the failure kind.
 */
async function submitLead(
  values: ContactValues,
  captchaToken: string,
): Promise<ContactFailure | null> {
  const supa = createAnonClient();
  if (!supa) return 'generic';
  const { error } = await supa.functions.invoke('contact-enquiry', {
    body: {
      ...values,
      phone: values.phone || undefined,
      sourcePage: window.location.pathname,
      captchaToken,
    },
  });
  if (!error) return null;
  const status = (error as { context?: Response }).context?.status;
  if (status === 403) return 'captcha';
  if (status === 429) return 'tooMany';
  return 'generic';
}

export function useContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [failure, setFailure] = useState<ContactFailure | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const captcha = useCaptcha();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = contactSchema.safeParse({
      name: form.get('name'),
      email: form.get('email'),
      phone: form.get('phone') ?? '',
      inquiryType: form.get('inquiryType'),
      message: form.get('message'),
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        fieldErrors[i.path[0] as string] = i.message;
      });
      setErrors(fieldErrors);
      return;
    }

    if (!captcha.token) {
      setErrors({ captcha: 'Please complete the security check' });
      return;
    }

    setErrors({});
    setFailure(null);
    setStatus('submitting');
    const result = await submitLead(parsed.data, captcha.token).catch(
      (): ContactFailure => 'generic',
    );
    if (result === null) {
      setSubmitted(true);
      return;
    }
    setFailure(result);
    setStatus('error');
    // The token was spent on the refused request; the retry needs a new one.
    captcha.reset();
  }

  return {
    errors,
    submitted,
    submitting: status === 'submitting',
    submitFailed: status === 'error',
    failure,
    captcha,
    handleSubmit,
  };
}
