import NextLink from 'next/link';
import {
  Box,
  Checkbox,
  FormControlLabel,
  FormHelperText,
  Link,
  Typography,
} from '@sinnapi/ui/atoms';
import { TERMS_ACCEPTANCE as T } from '../data/options';
import type { RegistrationFields } from '../hooks/useRegistrationFields';
import { fieldId } from '../utils/fieldId';

type Props = { fields: RegistrationFields; disabled: boolean };

/**
 * The one required "I agree" box. The policy links open a new tab so reading
 * them doesn't discard a half-filled form.
 */
export default function TermsAcceptance({ fields, disabled }: Props) {
  const { values, errors, set } = fields;
  const policy = (p: { label: string; href: string }) => (
    <Link component={NextLink} href={p.href} target="_blank" rel="noopener">
      {p.label}
    </Link>
  );

  return (
    <Box>
      <FormControlLabel
        sx={{ alignItems: 'flex-start', m: 0 }}
        control={
          <Checkbox
            id={fieldId('acceptedTerms')}
            disabled={disabled}
            checked={values.acceptedTerms}
            onChange={(e) => set('acceptedTerms', e.target.checked)}
            sx={{ pt: 0.25 }}
          />
        }
        label={
          <Typography variant="body2">
            {T.before} {policy(T.vendorTerms)} {T.and} {policy(T.escrowPolicy)}
            {T.after}
          </Typography>
        }
      />
      {errors.acceptedTerms && (
        <FormHelperText error sx={{ ml: 4 }}>
          Tick this box to send your application
        </FormHelperText>
      )}
    </Box>
  );
}
