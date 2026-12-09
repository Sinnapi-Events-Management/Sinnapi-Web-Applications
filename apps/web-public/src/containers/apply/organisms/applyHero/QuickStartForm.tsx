'use client';
import { useState, type FormEvent } from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Button, Grid, Link, Typography } from '@sinnapi/ui/atoms';
import { FormField } from '@sinnapi/ui/molecules';
import { PhoneField } from '@sinnapi/ui/phone';
import ArrowForward from '@mui/icons-material/ArrowForward';
import {
  quickStartSchema,
  type QuickStartValues,
} from '@/containers/vendorRegistration/data/schema';
import { VENDOR_APPLY_HREF, saveVendorApplyDraft } from '@/lib/vendorApplyDraft';
import { APPLY_QUICK_START_ID } from '../../utils/anchors';

type Errors = Partial<Record<keyof QuickStartValues, string>>;

const NAME_ID = 'apply-quick-start-business';
const PHONE_ID = 'apply-quick-start-phone';

/** White fields on the ivory/charcoal header, so they read as inputs. */
const FIELD_SX = { '& .MuiOutlinedInput-root': { bgcolor: 'background.paper' } } as const;

/**
 * The application, started in the header: business name and phone, then on
 * to /apply/register with both already filled in.
 *
 * Why in the header: most applicants are not technical and decide on the
 * first screen. Typing into the page they landed on is one step closer than a
 * button to another page, and the two answers carried forward make the full
 * form feel already begun. Services, documents and the agreement stay on the
 * full form; a multi-select here would push the button off a phone screen.
 */
export default function QuickStartForm() {
  const router = useRouter();
  const [values, setValues] = useState<QuickStartValues>({ businessName: '', ownerPhone: '' });
  const [errors, setErrors] = useState<Errors>({});

  function set<K extends keyof QuickStartValues>(key: K, value: QuickStartValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = quickStartSchema.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof QuickStartValues;
        next[key] ??= issue.message;
      });
      setErrors(next);
      document.getElementById(next.businessName ? NAME_ID : PHONE_ID)?.focus();
      return;
    }
    saveVendorApplyDraft(parsed.data);
    router.push(VENDOR_APPLY_HREF);
  }

  return (
    <Box
      component="form"
      id={APPLY_QUICK_START_ID}
      noValidate
      onSubmit={handleSubmit}
      aria-label="Start your vendor application"
    >
      <Grid container spacing={1.5} sx={FIELD_SX}>
        <Grid item xs={12} md={5}>
          <FormField
            id={NAME_ID}
            name="businessName"
            label="Business name"
            autoComplete="organization"
            fullWidth
            required
            value={values.businessName}
            onChange={(e) => set('businessName', e.target.value)}
            error={errors.businessName}
          />
        </Grid>
        <Grid item xs={12} md={7}>
          <PhoneField
            id={PHONE_ID}
            name="ownerPhone"
            label="Phone (WhatsApp)"
            required
            value={values.ownerPhone}
            onChange={(v) => set('ownerPhone', v)}
            error={errors.ownerPhone}
          />
        </Grid>
      </Grid>

      <Box
        sx={{
          mt: 1.5,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: { xs: 1, sm: 2 },
        }}
      >
        <Button
          type="submit"
          variant="contained"
          disableElevation
          endIcon={<ArrowForward />}
          sx={{ minHeight: { xs: 48, md: 52 }, px: { xs: 2.5, md: 3.5 }, fontWeight: 700 }}
        >
          Start your application
        </Button>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ textAlign: { xs: 'center', sm: 'left' } }}
        >
          About 2 minutes · 30-day free trial ·{' '}
          <Link component={NextLink} href="/pricing">
            View pricing
          </Link>
        </Typography>
      </Box>
    </Box>
  );
}
