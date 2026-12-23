import { createElement } from 'react';

import { useT } from '@/lib/i18n';

import { useWidgetActions } from '@/features/widgets/hooks';
import { WIDGET_TYPE_NAMES, WIDGET_TYPES } from '@/features/widgets/widget-types';

export function AddWidgetGrid({ onAdd }: { onAdd: (id: string) => void }) {
  const t = useT();
  const { add } = useWidgetActions();

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 in-data-compact:grid-cols-3 in-data-compact:gap-1.5">
      {WIDGET_TYPE_NAMES.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onAdd(add(type))}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-[12px] border-0 bg-card px-2 py-4 text-[13px] font-medium text-foreground ring-1 ring-border transition-colors duration-150 [font-family:inherit] in-data-compact:gap-1.5 in-data-compact:px-1 in-data-compact:py-2.5 in-data-compact:text-[12px] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          {createElement(WIDGET_TYPES[type].icon, {
            className: 'text-[20px] text-muted-foreground',
          })}
          {t(WIDGET_TYPES[type].title)}
        </button>
      ))}
    </div>
  );
}
