import type { ComponentProps, ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function Hint({
  label,
  subtitle,
  side,
  children,
}: {
  label: ReactNode;
  subtitle?: string;
  side?: ComponentProps<typeof TooltipContent>['side'];
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>

      <TooltipContent side={side}>
        {label}
        {subtitle && <span className="text-[8px]">{subtitle}</span>}
      </TooltipContent>
    </Tooltip>
  );
}
