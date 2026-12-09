'use client';
import { Stack, Button, CircularProgress } from '@sinnapi/ui/atoms';
import { Alert } from '@sinnapi/ui/molecules';
import { CaptchaField } from '@sinnapi/ui/forms';
import { CONTACT } from '@sinnapi/utils/constants';
import { TURNSTILE_SITE_KEY } from '@/lib/captcha';
import { useContactForm } from './hooks/useContactForm';
import ContactFields from './molecules/ContactFields';
import ContactSuccess from './molecules/ContactSuccess';

export default function ContactFormClient() {
  const { errors, submitted, submitting, submitFailed, failure, captcha, handleSubmit } =
    useContactForm();

  if (submitted) {
    return <ContactSuccess />;
  }

  return (
    <Stack component="form" spacing={3} onSubmit={handleSubmit} noValidate>
      {submitFailed && (
        <Alert severity="error">
          {failure === 'captcha'
            ? 'The security check expired. Please complete it again and resend.'
            : failure === 'tooMany'
              ? `You've sent several messages in the last hour. We'll reply soon — or email ${CONTACT.email}.`
              : `Something went wrong sending your message. Please try again, or email ${CONTACT.email}.`}
        </Alert>
      )}
      <ContactFields errors={errors} disabled={submitting} />
      <CaptchaField {...captcha.fieldProps} siteKey={TURNSTILE_SITE_KEY} action="contact-enquiry" />
      {errors.captcha && (
        <Alert severity="warning" sx={{ mt: -1 }}>
          {errors.captcha}
        </Alert>
      )}
      <Button
        type="submit"
        variant="contained"
        size="large"
        disabled={submitting}
        startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        sx={{ alignSelf: { sm: 'flex-start' } }}
      >
        {submitting ? 'Sending…' : 'Send message'}
      </Button>
    </Stack>
  );
}
