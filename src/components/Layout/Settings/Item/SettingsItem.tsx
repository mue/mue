import type { ReactNode } from 'react';
import { cn } from 'cn';

export const rowClass =
  'flex items-center justify-between border-0 border-b border-solid border-sidebar-border py-8 transition duration-400 ease-in-out last:mb-8 [&_p]:text-glass-muted!';

export function Row({
  final,
  inactive,
  children,
}: {
  final?: boolean;
  inactive?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(rowClass, final && 'border-b-0', inactive && 'pointer-events-none opacity-50')}
    >
      {children}
    </div>
  );
}

export function Content({ title, subtitle }: { title?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex max-w-1/2 flex-col gap-[5px]">
      <span className="title">{title}</span>
      <span className="subtitle">{subtitle}</span>
    </div>
  );
}

export function Action({ children }: { children?: ReactNode }) {
  return (
    <div className="flex w-[300px] flex-col items-end gap-2.5 [&_.link]:mt-2.5 [&_.link]:flex [&_.link]:flex-row [&_.link]:items-center [&_.link]:gap-[15px] [&_button]:mt-2.5">
      {children}
    </div>
  );
}
