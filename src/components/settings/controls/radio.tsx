import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import type { ReactNode } from 'react';

import { panelRows } from '@/components/classes';
import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';

type Option = { name: ReactNode; value: string };
type Props = Omit<ControlProps<string>, 'disabled'> & { label: string; options: Option[] };

export function Radio({ label, options, ...control }: Props) {
  const [value, select] = useChoice(control);

  return (
    <div className={panelRows} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const selected = value === option.value;

        return (
          <label
            key={option.value}
            className="relative flex min-h-11 cursor-pointer items-center justify-between gap-4 px-4 text-[14px]! text-foreground first:rounded-t-[12px] last:rounded-b-[12px] hover:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <span className="flex-1">{option.name}</span>

            <input
              type="radio"
              name={control.name}
              value={option.value}
              checked={selected}
              onChange={() => select(option.value)}
              className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
            />

            <span
              className={cn(
                'pointer-events-none box-border grid size-[18px] shrink-0 place-items-center rounded-full border-2 border-solid transition-colors duration-150',
                selected ? 'border-brand' : 'border-input',
              )}
            >
              {selected && <span className={cn(popStyles, 'size-2 rounded-full bg-brand')} />}
            </span>
          </label>
        );
      })}
    </div>
  );
}
