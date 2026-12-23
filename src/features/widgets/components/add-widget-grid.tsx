import { createElement } from 'react';

import { useT } from '@/lib/i18n';

import { useWidgetActions } from '@/features/widgets/hooks';
import { WIDGET_TYPE_NAMES, WIDGET_TYPES } from '@/features/widgets/widget-types';

export function AddWidgetGrid({ onAdd }: { onAdd: (id: string) => void }) {
  const t = useT();
  const { add } = useWidgetActions();

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5">
      {WIDGET_TYPE_NAMES.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onAdd(add(type))}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-[12px] border-0 bg-modal px-2 py-4 text-[13px] text-glass-foreground shadow-[0_0_0_1px_var(--modal-active)] transition-colors duration-200 [font-family:inherit] hover:bg-modal-active focus-visible:ring-3 focus-visible:ring-brand"
        >
          {createElement(WIDGET_TYPES[type].icon, { className: 'text-[22px] text-glass-muted' })}
          {t(WIDGET_TYPES[type].title)}
        </button>
      ))}
    </div>
  );
}
