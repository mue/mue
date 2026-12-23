import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

import { WidgetScope } from '@/lib/settings';

import { placementStyle } from '@/features/widgets/api/geometry';
import type { WidgetItem } from '@/features/widgets/settings';

type Props = { item: WidgetItem; editing: boolean; children: ReactNode };

export function WidgetFrame({ item, editing, children }: Props) {
  const { id, type, position, width, height, settings } = item;

  const layer = type !== 'embed' ? 'z-1' : settings?.renderAbove ? 'z-2' : 'z-0';

  return (
    <WidgetScope value={id}>
      <div
        data-widget={id}
        data-sized={width === null ? undefined : true}
        className={cn(
          'flex max-w-full translate-x-[calc(var(--shift-x,0px)+var(--drag-x,0px))] translate-y-[calc(var(--shift-y,0px)+var(--drag-y,0px))] flex-col',
          layer,
          width === null ? 'items-center' : 'items-stretch',
          position && 'absolute',
          position && width === null && 'w-max',
          editing ? 'empty:h-12 empty:w-40' : 'empty:hidden',
        )}
        style={
          {
            ...(position && placementStyle(position)),
            ...(width !== null && { width }),
            ...(height !== null && { height }),
          } as CSSProperties
        }
      >
        {children}
      </div>
    </WidgetScope>
  );
}
