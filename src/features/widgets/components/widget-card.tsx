import { cn } from 'cn';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  subtitle?: string;
  zoom: number;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function WidgetCard({ title, subtitle, zoom, actions, className, children }: Props) {
  return (
    <section
      aria-label={title}
      style={{ zoom: zoom / 100 }}
      className={cn(
        'glass group/card page-fade flex w-[300px] max-w-full flex-col overflow-hidden text-start text-[14px] in-data-sized:w-full',
        className,
      )}
    >
      <div className="flex min-h-8 items-center gap-0.5 py-2 ps-4 pe-2">
        <div className="me-auto flex min-w-0 cursor-default items-baseline gap-2 select-none">
          <span className="title truncate text-[15px] font-medium">{title}</span>

          {subtitle && (
            <span className="subtitle shrink-0 text-[13px] text-glass-muted">{subtitle}</span>
          )}
        </div>

        {actions && (
          <div className="flex opacity-0 transition-opacity duration-150 group-focus-within/card:opacity-100 group-hover/card:opacity-100 pointer-coarse:opacity-100">
            {actions}
          </div>
        )}
      </div>

      {children}
    </section>
  );
}
