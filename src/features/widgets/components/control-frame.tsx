import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

import { useSetting } from '@/lib/settings';

import { placementStyle } from '@/features/widgets/api/geometry';
import { dragOffset } from '@/features/widgets/components/drag-offset';
import type { ControlId } from '@/features/widgets/settings';

type Props = { id: ControlId; className?: string; children: ReactNode };

export function ControlFrame({ id, className, children }: Props) {
  const position = useSetting(`widgets.controls.${id}`);

  return (
    <div
      data-control={id}
      className={cn('absolute w-max', dragOffset, className)}
      style={placementStyle(position) as CSSProperties}
    >
      {children}
    </div>
  );
}

export const revealArea = 'group before:absolute before:-inset-x-24 before:-inset-y-4 before:-z-1';

export const revealed =
  'invisible opacity-0 transition-[visibility,opacity] duration-200 ease-linear group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100';
