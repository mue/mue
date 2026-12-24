import { cn } from 'cn';
import type { ReactNode } from 'react';

import { emptyNewMessage, subtitleStyle } from '@/components/classes';

type Props = {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
  children?: ReactNode;
};

export function EmptyState({ icon, title, description, className, children }: Props) {
  return (
    <div className={cn('box-border grid min-h-[200px] place-items-center p-8', className)}>
      <div className={emptyNewMessage}>
        {icon}
        <span className="text-[15px] font-semibold text-foreground">{title}</span>
        <span className={subtitleStyle}>{description}</span>
        {children && <div className="mt-4 flex justify-center">{children}</div>}
      </div>
    </div>
  );
}
