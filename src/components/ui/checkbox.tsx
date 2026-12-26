import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

const looks = {
  settings:
    'border-muted-foreground checked:border-brand checked:bg-brand focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  glass:
    'border-glass-muted hover:border-glass-foreground checked:border-primary checked:bg-primary focus-visible:ring-glass-foreground focus-visible:ring-offset-0',
};

type Props = Omit<ComponentProps<'input'>, 'type' | 'onChange'> & {
  look?: keyof typeof looks;
  onChange: () => void;
};

export function Checkbox({ look = 'settings', className, onChange, ...props }: Props) {
  return (
    <span className={cn('relative grid size-[18px] shrink-0 place-items-center', className)}>
      <input
        type="checkbox"
        onChange={onChange}
        className={cn(
          'peer m-0 size-full cursor-[inherit] appearance-none rounded-[6px] border-[1.5px] border-solid bg-transparent transition-[background-color,border-color,scale] duration-200 ease-out-expo outline-none focus-visible:ring-2 active:scale-85 motion-reduce:transition-none',
          looks[look],
        )}
        {...props}
      />

      <CheckIcon
        aria-hidden
        strokeWidth={3.5}
        className="pointer-events-none absolute size-3 scale-50 text-primary-foreground opacity-0 transition-[scale,opacity] duration-200 ease-out-expo peer-checked:scale-100 peer-checked:opacity-100 motion-reduce:transition-none"
      />
    </span>
  );
}
