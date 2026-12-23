import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

import { useControl, type ControlProps } from '@/components/settings/controls/control';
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

const THUMB = 14;

const setSliding = (sliding: boolean) => {
  document.documentElement.toggleAttribute('data-sliding', sliding);
};

const hoverPosition = (event: PointerEvent<HTMLInputElement>) => {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const along = Math.min(1, Math.max(0, (event.clientX - left - THUMB / 2) / (width - THUMB)));

  return getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 - along : along;
};

export function Slider({
  name,
  value: initial,
  title,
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
        onPointerDown={() => setSliding(true)}
        onPointerUp={() => setSliding(false)}
        onPointerCancel={() => setSliding(false)}
        onKeyDown={() => setSliding(true)}
        onKeyUp={() => setSliding(false)}
        onBlur={() => setSliding(false)}
        onPointerMove={(event) => {
          event.currentTarget.style.setProperty('--hover', `${hoverPosition(event) * 100}%`);
        }}
        onPointerLeave={(event) => event.currentTarget.style.removeProperty('--hover')}
        className="slider-range min-w-0 flex-1"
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
