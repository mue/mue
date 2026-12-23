import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { CardTitle } from '@/features/widgets/components/card-title';

type Props = {
  type: 'notes' | 'todo';
  subtitle?: string;
  zoom: number;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function WidgetCard({ type, subtitle, zoom, actions, className, children }: Props) {
  const t = useT();
  const name = useSetting(`${type}.name`);

  const title = name || t(`${type}.settings.title`);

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
        <div className="me-auto flex min-w-0 flex-1 cursor-default items-center gap-3 select-none">
          <CardTitle type={type} name={name} title={title} />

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
