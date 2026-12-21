import { ToggleButton, ToggleButtonGroup } from '@sinnapi/ui';

type Props = {
  currencies: string[];
  value: string | null;
  onChange: (currency: string) => void;
};

/**
 * Picks which currency a chart draws. Renders nothing for a single currency —
 * the common case — so the switch appears only when there is a real choice.
 */
export default function CurrencySwitch({ currencies, value, onChange }: Props) {
  if (currencies.length < 2) return null;
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={value}
      onChange={(_, next: string | null) => next && onChange(next)}
      aria-label="Currency"
    >
      {currencies.map((currency) => (
        <ToggleButton key={currency} value={currency} sx={{ px: 1.25, py: 0.25 }}>
          {currency}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
