import type { KeyboardEvent } from 'react';

import { dragHandlers } from '@/components/settings/controls/colour/use-drag';
import { NumberField } from '@/components/settings/controls/number-field';
import { useT } from '@/lib/i18n';

const SNAP = 15;

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

const turn = (degrees: number) => ((degrees % 360) + 360) % 360;

type Props = { value: number; label: string; onChange: (degrees: number) => void };

export function AngleDial({ value, label, onChange }: Props) {
  const t = useT();

  const nudge = (event: KeyboardEvent) => {
    const step = STEPS[event.key];

    if (step) {
      event.preventDefault();
      onChange(turn(value + step * (event.shiftKey ? SNAP : 1)));
    }
  };

  const point = dragHandlers({
    onMove: ({ x, y, event }) => {
      const degrees = turn((Math.atan2(x - 0.5, 0.5 - y) * 180) / Math.PI);

      onChange(turn(event.shiftKey ? Math.round(degrees) : Math.round(degrees / SNAP) * SNAP));
    },
  });

  return (
    <div className="flex items-center gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={value}
        aria-valuetext={`${value}°`}
        onKeyDown={nudge}
        {...point}
        className="relative size-11 cursor-grab touch-none rounded-full bg-muted ring-1 ring-border hover:ring-input focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      >
        <span className="absolute inset-0" style={{ rotate: `${value}deg` }}>
          <span className="absolute top-1.5 left-1/2 h-4 w-0.5 -translate-x-1/2 rounded-full bg-brand" />
          <span className="absolute top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-brand" />
        </span>
      </div>

      <NumberField
        value={value}
        label={t('settings.controls.edit_value', { title: label })}
        min={0}
        max={360}
        unit="°"
        onChange={(next) => onChange(turn(next))}
      />
    </div>
  );
}
