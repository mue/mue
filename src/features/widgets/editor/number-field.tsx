import { useState } from 'react';

import { fieldLabel } from '@/components/settings/controls/control';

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
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className={fieldLabel}>{label}</span>

      <input
        type="number"
        value={draft ?? value ?? ''}
        placeholder={placeholder}
        min={min}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setDraft(null)}
        className="box-border h-10 w-full rounded-[10px] border border-solid border-modal-active bg-modal px-3 text-[14px] text-glass-foreground transition duration-200 outline-none [font-family:inherit] placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground"
      />
    </label>
  );
}
