import { cn } from 'cn';
import type { ReactNode } from 'react';

import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

type Props = {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
  children?: ReactNode;
};

export function EmptyState({ icon, title, description, className, children }: Props) {
  return (
    <div className={cn('grid h-[400px] place-items-center [&_button]:px-5', className)}>
      <div className={emptyNewMessage}>
        {icon}
        <span className={titleStyle}>{title}</span>
        <span className={subtitleStyle}>{description}</span>
        {children}
      </div>
    </div>
  );
}
