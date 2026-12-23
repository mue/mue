import { useState, type CSSProperties, type KeyboardEvent } from 'react';

import { announce, useControl, type ControlProps } from '@/components/settings/controls/control';
import { useT } from '@/lib/i18n';

type Props = Omit<ControlProps<number>, 'name'> & {
  name?: ControlProps<number>['name'];
  value?: number;
  title: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
};

const thumb = [
  '[&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgb(0_0_0/10%),0_1px_4px_rgb(0_0_0/40%)] [&::-webkit-slider-thumb]:transition-transform enabled:hover:[&::-webkit-slider-thumb]:scale-115',
  '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgb(0_0_0/10%),0_1px_4px_rgb(0_0_0/40%)] [&::-moz-range-thumb]:transition-transform enabled:hover:[&::-moz-range-thumb]:scale-115',
].join(' ');

export function Slider({
  name,
  value: initial,
  title,
  element,
  onChange,
  disabled,
  min,
  max,
  step = 1,
  unit,
}: Props) {
  const t = useT();

  const [value, setValue] = useControl<number>(name, initial ?? min);
  const [draft, setDraft] = useState<string | null>(null);

  const change = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));

    setValue(clamped);
    onChange?.(clamped);
    announce(element);
  };

  const commit = () => {
    if (draft === null) {
      return;
    }

    const typed = Number(draft);

    setDraft(null);

    if (draft.trim() !== '' && !Number.isNaN(typed)) {
      change(Math.round(typed / step) * step);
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

  const progress = `${((value - min) / (max - min)) * 100}%`;

  return (
    <div className="flex w-[280px] max-w-full items-center gap-3">
      <input
        type="range"
        value={value}
        onChange={(event) => change(Number(event.target.value))}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={title}
        style={{ '--progress': progress } as CSSProperties}
        className={`m-0 h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-[linear-gradient(to_right,var(--brand)_var(--progress),var(--input)_var(--progress))] ring-offset-4 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 rtl:bg-[linear-gradient(to_left,var(--brand)_var(--progress),var(--input)_var(--progress))] ${thumb}`}
      />

      <label className="box-border flex h-9 w-[76px] shrink-0 cursor-text items-center rounded-[10px] bg-muted px-2.5 text-[14px]! text-muted-foreground tabular-nums ring-1 ring-transparent transition-shadow duration-150 focus-within:ring-2 focus-within:ring-ring hover:ring-border focus-within:hover:ring-ring">
        <input
          type="number"
          inputMode="decimal"
          value={draft ?? value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          aria-label={t('settings.controls.edit_value', { title })}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={editKey}
          className="w-0 min-w-0 flex-1 [appearance:textfield] border-0 bg-transparent p-0 text-[14px] text-foreground tabular-nums [font-family:inherit] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {unit}
      </label>
    </div>
  );
}
