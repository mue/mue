import { glideStyles, useGlide } from '@mue/ui/motion';
import { cn } from 'cn';
import { useState, type ReactNode } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';
import { crossFade } from '@/utils/cross-fade';

type Option = { value: string; label: string; hint?: string; preview: ReactNode };
type Props = Omit<ControlProps<string>, 'disabled'> & {
  label: string;
  options: Option[];
  large?: boolean;
  blend?: boolean;
};

export function Tiles({ label, options, large, blend, ...control }: Props) {
  const [value, select] = useChoice(control);
  const glide = useGlide();
  const [pressed, setPressed] = useState<string | null>(null);

  const choose = (next: string) => {
    if (!blend) {
      select(next);
      return;
    }

    setPressed(next);

    crossFade(() => {
      select(next);
      setPressed(null);
    });
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'grid gap-3 pb-1.5',
        large
          ? 'grid-cols-[repeat(auto-fit,minmax(180px,1fr))] max-md:grid-cols-[repeat(auto-fit,minmax(100px,1fr))]'
          : 'grid-cols-[repeat(auto-fit,minmax(116px,1fr))]',
      )}
    >
      {options.map((option) => {
        const selected = value === option.value;

        return (
          <label
            key={option.value}
            className="group relative flex cursor-pointer flex-col gap-2 rounded-[10px] text-center text-[13px]! ring-offset-4 ring-offset-card has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={control.name}
              value={option.value}
              checked={(pressed ?? value) === option.value}
              onChange={() => choose(option.value)}
              className="absolute inset-0 z-1 m-0 size-full cursor-pointer opacity-0"
            />

            <span
              aria-hidden
              className={cn(
                large ? 'h-32 max-md:h-24' : 'h-24',
                'relative isolate grid place-items-center overflow-hidden rounded-[10px] bg-muted transition-shadow duration-150',
                'ring-1 ring-border',
                !selected && 'group-hover:ring-2 group-hover:ring-input',
              )}
            >
              {option.preview}
            </span>

            {selected && (
              <span
                ref={glide}
                data-glide
                aria-hidden
                className={cn(
                  glideStyles,
                  large ? 'h-32 max-md:h-24' : 'h-24',
                  'inset-x-0 top-0 rounded-[10px] ring-2 ring-brand',
                )}
              />
            )}

            <span
              className={cn(
                large ? 'text-[16px] leading-tight font-semibold' : 'font-medium',
                selected || large ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {option.label}

              {option.hint && (
                <span className="mt-1 block text-[13px] font-normal text-muted-foreground">
                  {option.hint}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
