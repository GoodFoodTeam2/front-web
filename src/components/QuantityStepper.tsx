import { Minus, Plus } from 'lucide-react';

const MAX_QUANTITY = 99;

type Props = {
  value: number;
  label: string;
  disabled?: boolean;
  onChange: (value: number) => void;
};

export function QuantityStepper({ value, label, disabled, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label="Diminuer la quantité"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={18} />
      </button>
      <output>{value}</output>
      <button
        type="button"
        aria-label="Augmenter la quantité"
        disabled={disabled || value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
