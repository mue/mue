import { cn } from 'cn';
import { useState } from 'react';

import { field, fieldLabel } from '@/components/classes';

type Props = {
  label: string;
  value: number | null;
  placeholder?: string;
  min?: number;
  onChange: (value: number | null) => void;
};

export function NumberField({ label, value, placeholder, min, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const change = (text: string) => {
    setDraft(text);
    const number = Number(text);

    if (text.trim() === '') {
      if (placeholder) {
        onChange(null);
      }

      return;
    }

    if (!Number.isNaN(number) && (min === undefined || number >= min)) {
      onChange(Math.round(number));
    }
  };

  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className={fieldLabel}>{label}</span>

      <input
        type="number"
        value={draft ?? value ?? ''}
        placeholder={placeholder}
        min={min}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setDraft(null)}
        className={cn(field, 'h-8 min-h-0 w-full')}
      />
    </label>
  );
}
