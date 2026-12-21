import { forwardRef } from 'react';
import { Chip, isPaymentRail, type PaymentRail } from '@sinnapi/ui';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';
import HandshakeOutlined from '@mui/icons-material/HandshakeOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';

type Props = {
  paymentType: string | null;
  /** Outlined, quiet variant for the card footer. */
  quiet?: boolean;
};

/** The plain-words name of an event's payment terms. */
function termsLabel(rail: PaymentRail | null): string {
  if (rail === 'escrow') return 'Sinnapi escrow';
  if (rail === 'direct') return 'Off platform';
  return 'Each booking chooses';
}

/**
 * The event's payment terms as a tag. Shared by the card footer and the
 * terms row on the event page, so the two always say the same thing.
 * forwardRef so a Tooltip can wrap it.
 */
const EventTermsTag = forwardRef<HTMLDivElement, Props>(function EventTermsTag(
  { paymentType, quiet = false, ...rest },
  ref,
) {
  const rail = isPaymentRail(paymentType) ? paymentType : null;
  const icon =
    rail === 'escrow' ? (
      <ShieldOutlined />
    ) : rail === 'direct' ? (
      <HandshakeOutlined />
    ) : (
      <PaymentsOutlined />
    );

  return (
    <Chip
      ref={ref}
      {...rest}
      size="small"
      icon={icon}
      label={termsLabel(rail)}
      variant={quiet || !rail ? 'outlined' : 'filled'}
      color={rail === 'escrow' && !quiet ? 'secondary' : 'default'}
      sx={
        quiet
          ? {
              borderColor: 'divider',
              color: 'text.secondary',
              '& .MuiChip-icon': { color: 'inherit' },
            }
          : undefined
      }
    />
  );
});

export default EventTermsTag;
