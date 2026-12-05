import { FiMinus, FiPlus } from 'react-icons/fi';

export default function QuantitySelector({ value, max = 10, onChange, disabled }) {
  const limit = Math.max(Math.min(max, 10), 1);
  return (
    <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5">
      <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-white/10 disabled:opacity-40"><FiMinus /></button>
      <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={disabled || value >= limit} onClick={() => onChange(value + 1)} className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-white/10 disabled:opacity-40"><FiPlus /></button>
    </div>
  );
}
