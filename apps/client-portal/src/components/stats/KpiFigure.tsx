import { Box, formatAmount } from '@sinnapi/ui';

type Props = { kind: 'money'; currency: string; amount: number } | { kind: 'count'; value: number };

/**
 * The headline number, Stripe-style: the currency code set small and muted
 * beside a large figure, so the eye lands on the amount. Tabular lining
 * numerals keep figures in neighbouring cells the same width (both values are
 * written: `font-variant-numeric` is not additive). Zero is muted — "nothing"
 * should not shout as loudly as a real figure.
 */
export default function KpiFigure(props: Props) {
  const amount = props.kind === 'money' ? props.amount : props.value;
  const zero = Number(amount) === 0;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'baseline',
        gap: 0.75,
        minWidth: 0,
        color: zero ? 'text.disabled' : 'text.primary',
        fontVariantNumeric: 'lining-nums tabular-nums',
      }}
    >
      {props.kind === 'money' && (
        <Box
          component="span"
          sx={{
            fontSize: '0.875rem',
            fontWeight: 600,
            color: 'text.secondary',
            letterSpacing: 0.5,
          }}
        >
          {props.currency}
        </Box>
      )}
      <Box
        component="span"
        sx={{
          fontSize: { xs: '1.5rem', sm: '1.875rem' },
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {props.kind === 'money'
          ? formatAmount(props.amount, props.currency, { bare: true })
          : props.value.toLocaleString()}
      </Box>
    </Box>
  );
}
