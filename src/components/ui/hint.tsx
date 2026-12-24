import { Tooltip } from '@mue/ui/tooltip';
import type { ComponentProps, ReactNode } from 'react';

type Props = {
  label: ReactNode;
  subtitle?: string;
  side?: ComponentProps<typeof Tooltip>['side'];
  children: ReactNode;
};

export function Hint({ label, subtitle, side, children }: Props) {
  const content = (
    <span className="wrap-anywhere">
      {label}
      {subtitle && <span className="block font-normal text-muted-foreground">{subtitle}</span>}
    </span>
  );

  return (
    <Tooltip label={content} side={side}>
      {children}
    </Tooltip>
  );
}
