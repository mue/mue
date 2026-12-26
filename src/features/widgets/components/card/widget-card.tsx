import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { CardTitle, type CardType } from '@/features/widgets/components/card/card-title';

type Props = {
  type: CardType;
  fallback?: string;
  subtitle?: string;
  zoom: number;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function WidgetCard({
  type,
  fallback,
  subtitle,
  zoom,
  actions,
  className,
  children,
}: Props) {
  const t = useT();
  const name = useSetting(`${type}.name`);

  const defaultTitle = fallback ?? t(`${type}.settings.title`);
  const title = name || defaultTitle;

  return (
    <section
      aria-label={title}
      data-part="card"
      style={{ zoom: zoom / 100 }}
      className={cn(
        'glass group/card page-fade flex w-[300px] max-w-full flex-col overflow-hidden text-start text-[14px] in-data-sized:w-full',
        className,
      )}
    >
      <div className={cn('flex min-h-8 items-center gap-0.5 py-2 ps-4', actions ? 'pe-2' : 'pe-4')}>
        <div
          className={cn(
            'me-auto flex min-w-0 flex-1 cursor-default items-baseline gap-3 select-none',
            actions && 'pe-1.5',
          )}
        >
          <CardTitle type={type} name={name} title={title} fallback={defaultTitle} />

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
