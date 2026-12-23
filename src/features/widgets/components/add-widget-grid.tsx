import { cn } from 'cn';
import { createElement } from 'react';

import { card } from '@/components/classes';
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
          className={cn(
            card,
            'flex cursor-pointer flex-col items-center gap-2 border-0 px-2 py-4 text-[13px] font-medium [font-family:inherit] in-data-compact:gap-1.5 in-data-compact:px-1 in-data-compact:py-2.5 in-data-compact:text-[12px] focus-visible:ring-2 focus-visible:ring-ring',
          )}
        >
          {createElement(WIDGET_TYPES[type].icon, {
            className:
              'text-[20px] text-muted-foreground transition-colors duration-150 group-hover/card:text-brand-ink',
          })}
          {t(WIDGET_TYPES[type].title)}
        </button>
      ))}
    </div>
  );
}
