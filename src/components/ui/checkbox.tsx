import { cn } from 'cn';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'input'>, 'type' | 'onChange'> & { onChange: () => void };

export function Checkbox({ className, onChange, ...props }: Props) {
  return (
    <span className={cn('relative grid size-[18px] shrink-0 place-items-center', className)}>
      <input
        type="checkbox"
        onChange={onChange}
        className="peer m-0 size-full cursor-[inherit] appearance-none rounded-[6px] border-[1.5px] border-solid border-muted-foreground bg-transparent transition-[background-color,border-color,scale] duration-200 ease-out-expo outline-none checked:border-brand checked:bg-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-85 motion-reduce:transition-none"
        {...props}
      />

      <svg
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden
        className="pointer-events-none absolute size-3 text-primary-foreground opacity-0 transition-[stroke-dashoffset,opacity] duration-200 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] peer-checked:opacity-100 peer-checked:[stroke-dashoffset:0] motion-reduce:transition-none"
      >
        <path
          d="M2.5 6.5 5 9l4.5-5.5"
          pathLength={1}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
