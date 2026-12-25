import { glideStyles, useGlide } from '@mue/ui/motion';
import { cn } from 'cn';
import { useState, type ReactNode } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';
import { crossFade } from '@/utils/cross-fade';

type Option = { value: string; label: string; preview: ReactNode };
type Props = Omit<ControlProps<string>, 'disabled'> & {
  label: string;
  options: Option[];
  blend?: boolean;
};

export function Tiles({ label, options, blend, ...control }: Props) {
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
      className="grid grid-cols-[repeat(auto-fit,minmax(116px,1fr))] gap-3 pb-1.5 in-data-compact:grid-cols-[repeat(auto-fit,minmax(90px,1fr))]"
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
                'relative isolate grid h-24 place-items-center overflow-hidden rounded-[10px] bg-muted ring-1 ring-border transition-shadow duration-150',
                'after:absolute after:inset-0 after:bg-foreground after:opacity-0 after:transition-opacity after:duration-150 after:content-[""] group-hover:after:opacity-15',
                !selected && 'group-hover:ring-2 group-hover:ring-foreground/50',
              )}
            >
              {option.preview}
            </span>

            {selected && (
              <span
                ref={glide}
                data-glide
                aria-hidden
                className={cn(glideStyles, 'inset-x-0 top-0 h-24 rounded-[10px] ring-2 ring-brand')}
              />
            )}

            <span
              className={cn('font-medium', selected ? 'text-foreground' : 'text-muted-foreground')}
            >
              {option.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
