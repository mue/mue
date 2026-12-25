import { cn } from 'cn';
import { useRef, type ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { useFit } from '@/features/widgets/components/use-fit';
import type { Position } from '@/features/widgets/settings';

const DESCRIPTION_SIDES = {
  top: 'flex-col',
  bottom: 'flex-col-reverse',
  left: 'flex-row',
  right: 'flex-row-reverse',
} as const;

type Props = { position: Position | null; empty: boolean; children: ReactNode };

export function WidgetGroup({ position, empty, children }: Props) {
  const t = useT();
  const description = useSetting('group.description');
  const side = useSetting('group.descriptionSide');
  const background = useSetting('group.background');
  const colour = useSetting('group.colour');
  const direction = useSetting('group.direction');

  const content = useRef<HTMLDivElement>(null);
  const scale = useFit(content, position);

  return (
    <div style={{ zoom: scale }}>
      <div
        ref={content}
        className={cn('widget-group flex w-max items-center gap-3', DESCRIPTION_SIDES[side])}
      >
        {description && (
          <p className="widget-group-description m-0 max-w-[40ch] rounded-[8px] bg-popover px-2.5 py-1.5 text-center text-[14px]! font-medium whitespace-pre-line text-popover-foreground ring-1 ring-border [text-shadow:none]">
            {description}
          </p>
        )}

        <div
          className={cn(
            'widget-group-content flex w-max items-center justify-center gap-5 rounded-[12px]',
            direction === 'row'
              ? 'max-w-[calc(var(--group-room,100vw)-32px)] min-w-min flex-row flex-wrap'
              : 'flex-col',
            background !== 'none' && 'p-5',
            background !== 'none' && 'page-fade',
            background === 'glass' && 'glass',
            empty && 'min-h-24 min-w-48 border-2 border-dashed border-white/50',
          )}
          style={background === 'colour' ? { backgroundColor: colour } : undefined}
        >
          {empty ? (
            <span className="px-4 text-[14px] text-white">{t('group.widget.empty')}</span>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
