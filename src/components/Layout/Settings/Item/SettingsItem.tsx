import type { ReactNode } from 'react';
import { cn } from 'cn';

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
      className={cn('settingsRow', final && 'settingsNoBorder', inactive && 'preferencesInactive')}
    >
      {children}
    </div>
  );
}

export function Content({ title, subtitle }: { title?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="content">
      <span className="title">{title}</span>
      <span className="subtitle">{subtitle}</span>
    </div>
  );
}

export function Action({ children }: { children?: ReactNode }) {
  return <div className="action">{children}</div>;
}
