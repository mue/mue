import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';

type Option = { value: string; label: string; preview: ReactNode };
type Props = Omit<ControlProps<string>, 'disabled'> & { label: string; options: Option[] };

export function Tiles({ label, options, ...control }: Props) {
  const [value, select] = useChoice(control);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fit,minmax(116px,1fr))] gap-3 pb-1.5"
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
              checked={selected}
              onChange={() => select(option.value)}
              className="absolute inset-0 z-1 m-0 size-full cursor-pointer opacity-0"
            />

            <span
              aria-hidden
              className={cn(
                'relative isolate grid h-24 place-items-center overflow-hidden rounded-[10px] bg-muted transition-shadow duration-150',
                selected
                  ? 'ring-2 ring-brand'
                  : 'ring-1 ring-border group-hover:ring-2 group-hover:ring-input',
              )}
            >
              {option.preview}
            </span>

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
