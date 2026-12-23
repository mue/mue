import { PencilIcon } from 'lucide-react';
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';

import {
  announce,
  defaultOf,
  useControl,
  type ControlProps,
} from '@/components/settings/controls/control';
import { ResetLink } from '@/components/settings/controls/reset-link';
import { useT } from '@/lib/i18n';

type Props = Omit<ControlProps<number>, 'name'> & {
  name?: ControlProps<number>['name'];
  value?: number;
  title?: string;
  min: number | string;
  max: number | string;
  step?: number | string;
  marks?: { value: number; label: ReactNode }[];
};

const thumb = [
  '[&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-brand [&::-webkit-slider-thumb]:bg-glass-foreground [&::-webkit-slider-thumb]:shadow-[0_2px_6px_rgb(0_0_0/20%)] [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:duration-300 hover:[&::-webkit-slider-thumb]:scale-110 focus-visible:[&::-webkit-slider-thumb]:scale-115 focus-visible:[&::-webkit-slider-thumb]:ring-3 focus-visible:[&::-webkit-slider-thumb]:ring-brand enabled:active:[&::-webkit-slider-thumb]:scale-120 disabled:[&::-webkit-slider-thumb]:cursor-not-allowed',
  '[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-brand [&::-moz-range-thumb]:bg-glass-foreground [&::-moz-range-thumb]:shadow-[0_2px_6px_rgb(0_0_0/20%)] [&::-moz-range-thumb]:transition-all [&::-moz-range-thumb]:duration-300 hover:[&::-moz-range-thumb]:scale-110 focus-visible:[&::-moz-range-thumb]:scale-115 focus-visible:[&::-moz-range-thumb]:ring-3 focus-visible:[&::-moz-range-thumb]:ring-brand enabled:active:[&::-moz-range-thumb]:scale-120 disabled:[&::-moz-range-thumb]:cursor-not-allowed',
].join(' ');

export function Slider({
  name,
  value: initial,
  title,
  element,
  onChange,
  disabled,
  marks,
  ...props
}: Props) {
  const t = useT();

  const min = Number(props.min);
  const max = Number(props.max);
  const step = Number(props.step) || 1;
  const fallback = name ? defaultOf<number>(name) : (initial ?? min);

  const [value, setValue] = useControl<number>(name, initial ?? min);

  const [hover, setHover] = useState<{ value: number; position: number } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const animation = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const percent = (position: number) => ((position - min) / (max - min)) * 100;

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

    if (draft.trim() === '' || Number.isNaN(typed)) {
      return;
    }

    change(Math.round(typed / step) * step);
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

  const reset = () => {
    cancelAnimationFrame(animation.current);
    const start = value;
    const startTime = performance.now();

    const frame = (now: number) => {
      const progress = Math.min((now - startTime) / 300, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      if (progress < 1) {
        setValue(Math.round((start + (fallback - start) * eased) / step) * step);
        animation.current = requestAnimationFrame(frame);
      } else {
        change(fallback);
      }
    };

    animation.current = requestAnimationFrame(frame);
    toast(t('toasts.reset'));
  };

  const track = (event: MouseEvent) => {
    if (!input.current || disabled) {
      return;
    }

    const rect = input.current.getBoundingClientRect();
    const position = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const snapped = Math.round(((position / 100) * (max - min) + min) / step) * step;

    setHover({ position, value: Math.max(min, Math.min(max, snapped)) });
  };

  return (
    <div className="mb-[30px] w-[300px]">
      <div className="mb-3 flex items-center justify-between">
        <label className="group -ml-1.5 flex cursor-text items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors focus-within:bg-modal-active hover:bg-modal-active">
          <input
            type="number"
            inputMode="decimal"
            value={draft ?? value}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label={t('settings.controls.edit_value', { title: title ?? '' })}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={editKey}
            style={{ width: `${Math.max(String(draft ?? value).length, 2) + 1}ch` }}
            className="border-0 bg-transparent p-0 text-[1rem] font-semibold text-glass-foreground outline-none [appearance:textfield] [font-family:inherit] disabled:cursor-not-allowed [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />

          {!disabled && (
            <PencilIcon
              aria-hidden
              className="text-[14px] text-glass-muted opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
            />
          )}
        </label>

        <ResetLink
          onReset={reset}
          className="transition-all duration-200 hover:scale-105 [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:rotate-180"
        />
      </div>

      <div className="relative w-full" onMouseMove={track} onMouseLeave={() => setHover(null)}>
        <input
          ref={input}
          type="range"
          value={value}
          onChange={(event) => change(Number(event.target.value))}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          aria-label={title}
          style={{ '--slider-percentage': `${percent(value)}%` } as CSSProperties}
          className={`h-1.5 w-full cursor-pointer appearance-none rounded-[3px] bg-[linear-gradient(to_right,var(--brand)_0%,var(--brand)_var(--slider-percentage),var(--modal-active)_var(--slider-percentage),var(--modal-active)_100%)] outline-none transition-all duration-200 enabled:hover:h-2 enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${thumb}`}
        />

        {hover && !disabled && (
          <>
            <div
              className="pointer-events-none absolute top-1/2 z-1 size-3 -translate-1/2 rounded-full bg-brand opacity-60 shadow-[0_0_8px_rgb(255_92_37/50%)]"
              style={{ left: `${hover.position}%` }}
            />

            <div
              className="pointer-events-none absolute -top-[35px] z-2 -translate-x-1/2 rounded-sm bg-brand px-2 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-glass shadow-[0_2px_8px_rgb(0_0_0/15%)] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-t-brand after:content-['']"
              style={{ left: `${hover.position}%` }}
            >
              {hover.value}
            </div>
          </>
        )}

        {marks && marks.length > 0 && (
          <div className="relative mt-2 h-5 w-full">
            {marks.map((mark) => (
              <span
                key={mark.value}
                className="absolute -translate-x-1/2 text-[0.75rem] text-glass-muted"
                style={{ left: `${percent(mark.value)}%` }}
              >
                {mark.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
