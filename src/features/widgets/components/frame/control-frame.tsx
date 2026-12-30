import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { placementStyle } from '@/features/widgets/api/geometry/anchors';
import { dragOffset } from '@/features/widgets/components/frame/drag-offset';
import { editOnDoubleClick } from '@/features/widgets/editor/edit-on-double-click';
import type { ControlId } from '@/features/widgets/settings';

type Props = {
  id: ControlId;
  className?: string;
  open?: boolean;
  look?: CSSProperties;
  children: ReactNode;
};

export function ControlFrame({ id, className, open, look, children }: Props) {
  const t = useT();
  const position = useSetting(`widgets.controls.${id}`);

  return (
    <aside
      aria-label={t(`widgets.editor.${id}`)}
      data-control={id}
      data-open={open}
      onDoubleClick={(event) => editOnDoubleClick(event, id)}
      className={cn('absolute w-max', dragOffset, className)}
      style={{ ...look, ...placementStyle(position) } as CSSProperties}
    >
      {children}
    </aside>
  );
}
