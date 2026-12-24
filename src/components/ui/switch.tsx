import { cn } from 'cn';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'button'>, 'onChange' | 'type'> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function Switch({ checked, onChange, className, ...props }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'group/switch relative h-6 w-10 shrink-0 cursor-pointer rounded-full border-0 p-0 ring-offset-2 ring-offset-card transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-brand' : 'bg-input',
        className,
      )}
      {...props}
    >
      <span
        data-glide
        className={cn(
          'absolute top-[3px] h-[18px] w-[18px] rounded-full shadow-[0_1px_3px_rgb(0_0_0/35%)] transition-[inset-inline-start,width] duration-200 ease-out-expo group-active/switch:w-[22px] group-disabled/switch:w-[18px] motion-reduce:transition-none',
          checked
            ? 'start-[19px] bg-knob group-active/switch:start-[15px] group-disabled/switch:start-[19px]'
            : 'start-[3px] bg-white',
        )}
      />
    </button>
  );
}
