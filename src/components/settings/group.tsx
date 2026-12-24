import { cn } from 'cn';
import type { ReactNode } from 'react';

import { panel } from '@/components/classes';

type Props = {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  inactive?: boolean;
  children?: ReactNode;
};

export function Group({ title, description, action, inactive, children }: Props) {
  return (
    <section
      className={cn(
        'flex flex-col gap-2.5 transition-opacity duration-200',
        inactive && 'cursor-not-allowed opacity-50',
      )}
    >
      {(title || action || description) && (
        <div inert={inactive} className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-40">
            {title && (
              <h2 className="m-0! text-[15px]! leading-[1.4] font-semibold text-foreground">
                {title}
              </h2>
            )}

            {description && (
              <div className="mt-0.5 text-[13px] text-muted-foreground">{description}</div>
            )}
          </div>

          {action}
        </div>
      )}

      {children && (
        <div inert={inactive} className={cn(panel, 'divide-y divide-border')}>
          {children}
        </div>
      )}
    </section>
  );
}
