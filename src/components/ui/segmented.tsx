import { cn } from 'cn';
import { useId, type ReactNode } from 'react';

type Option<T extends string> = { value: T; label: ReactNode; icon?: ReactNode };

type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  className?: string;
};

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: Props<T>) {
  const group = useId();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex max-w-full rounded-[10px] bg-muted p-[3px]', className)}
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <label
            key={option.value}
            className={cn(
              'relative box-border flex h-[30px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-3 text-[13px]! font-medium whitespace-nowrap transition-colors duration-150 has-focus-visible:ring-2 has-focus-visible:ring-ring [&_svg]:text-[14px]',
              selected
                ? 'bg-background text-foreground ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <input
              type="radio"
              name={group}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
            />
            {option.icon}
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
