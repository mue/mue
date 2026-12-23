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
        'relative h-6 w-10 shrink-0 cursor-pointer rounded-full border-0 p-0 ring-offset-2 ring-offset-card transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-brand' : 'bg-input',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'absolute start-[3px] top-[3px] size-[18px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/35%)] transition-transform duration-200 ease-out-expo',
          checked && 'translate-x-4 rtl:-translate-x-4',
        )}
      />
    </button>
  );
}
