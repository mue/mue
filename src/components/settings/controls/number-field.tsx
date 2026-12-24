import { cn } from 'cn';
import { useState, type KeyboardEvent } from 'react';

type Props = {
  value: number;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
  onChange: (value: number) => void;
};

export function NumberField({
  value,
  label,
  min,
  max,
  step = 1,
  unit,
  disabled,
  className,
  onChange,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) {
      return;
    }

    const typed = Number(draft);

    setDraft(null);

    if (draft.trim() !== '' && !Number.isNaN(typed)) {
      onChange(Math.min(max, Math.max(min, Math.round(typed / step) * step)));
    }
  };

  const editKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }

    if (event.key === 'Escape' && draft !== null) {
      event.stopPropagation();
      setDraft(null);
    }
  };

  return (
    <label
      className={cn(
        'box-border flex h-9 w-[76px] shrink-0 cursor-text items-center rounded-[10px] bg-muted px-2.5 text-[14px]! text-muted-foreground tabular-nums ring-1 ring-transparent transition-shadow duration-150 focus-within:ring-2 focus-within:ring-ring hover:ring-border focus-within:hover:ring-ring',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <input
        type="number"
        inputMode="decimal"
        value={draft ?? value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={editKey}
        className="w-0 min-w-0 flex-1 [appearance:textfield] border-0 bg-transparent p-0 text-[14px] text-foreground tabular-nums [font-family:inherit] disabled:cursor-not-allowed [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      {unit}
    </label>
  );
}
