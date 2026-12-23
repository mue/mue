import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

const DESCRIPTION_SIDES = {
  top: 'flex-col',
  bottom: 'flex-col-reverse',
  left: 'flex-row',
  right: 'flex-row-reverse',
} as const;

type Props = { empty: boolean; editing: boolean; children: ReactNode };

export function WidgetGroup({ empty, editing, children }: Props) {
  const t = useT();
  const description = useSetting('group.description');
  const side = useSetting('group.descriptionSide');
  const background = useSetting('group.background');
  const colour = useSetting('group.colour');
  const direction = useSetting('group.direction');

  if (empty && !editing) {
    return null;
  }

  return (
    <div className={cn('widget-group flex items-center gap-3', DESCRIPTION_SIDES[side])}>
      {description && (
        <p className="widget-group-description m-0 max-w-[40ch] text-center text-[16px]! whitespace-pre-line text-white">
          {description}
        </p>
      )}

      <div
        className={cn(
          'widget-group-content flex items-center justify-center gap-5 rounded-[12px]',
          direction === 'row' ? 'flex-row' : 'flex-col',
          background !== 'none' && 'p-5',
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
  );
}
