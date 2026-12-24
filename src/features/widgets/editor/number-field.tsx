import { cn } from 'cn';
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

import { field, fieldLabel } from '@/components/classes';

const REPEAT_DELAY = 400;
const REPEAT_INTERVAL = 50;

const STEPS = [
  { direction: 1, Icon: ChevronUpIcon },
  { direction: -1, Icon: ChevronDownIcon },
];

type Props = {
  label: string;
  value: number | null;
  placeholder?: string;
  min?: number;
  startFrom?: () => number;
  onChange: (value: number | null) => void;
};

export function NumberField({ label, value, placeholder, min, startFrom, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const input = useRef<HTMLInputElement>(null);
  const repeat = useRef<number>(undefined);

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

  const step = (direction: number) => {
    if (input.current) {
      if (input.current.value === '' && startFrom) {
        input.current.value = String(startFrom());
      }

      input.current.stepUp(direction);
      change(input.current.value);
      setDraft(null);
    }
  };

  const release = () => window.clearTimeout(repeat.current);

  const press = (event: PointerEvent, direction: number) => {
    if (event.button !== 0) {
      return;
    }

    const again = () => {
      step(direction);
      repeat.current = window.setTimeout(again, REPEAT_INTERVAL);
    };

    release();
    step(direction);
    repeat.current = window.setTimeout(again, REPEAT_DELAY);
  };

  useEffect(() => () => window.clearTimeout(repeat.current), []);

  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className={fieldLabel}>{label}</span>

      <span className="relative flex">
        <input
          ref={input}
          type="number"
          value={draft ?? value ?? ''}
          placeholder={placeholder}
          min={min}
          onChange={(event) => change(event.target.value)}
          onBlur={() => setDraft(null)}
          className={cn(
            field,
            'h-8 min-h-0 w-full [appearance:textfield] pr-7 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
          )}
        />

        <span aria-hidden className="absolute inset-y-1 right-1 flex w-5 flex-col">
          {STEPS.map(({ direction, Icon }) => (
            <button
              key={direction}
              type="button"
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onPointerDown={(event) => press(event, direction)}
              onPointerUp={release}
              onPointerLeave={release}
              onPointerCancel={release}
              className="grid min-h-0 flex-1 cursor-pointer place-items-center rounded-[4px] border-0 bg-transparent p-0 text-[12px] text-muted-foreground transition-colors duration-150 hover:bg-border hover:text-foreground"
            >
              <Icon />
            </button>
          ))}
        </span>
      </span>
    </label>
  );
}
