import { cn } from 'cn';
import { createElement } from 'react';

import { card } from '@/components/classes';
import { useT } from '@/lib/i18n';

import { useWidgetActions } from '@/features/widgets/hooks';
import {
  WIDGET_CATEGORIES,
  WIDGET_TYPE_NAMES,
  WIDGET_TYPES,
} from '@/features/widgets/widget-types';

export function AddWidgetGrid({ onAdd }: { onAdd: (id: string) => void }) {
  const t = useT();
  const { add } = useWidgetActions();

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(240px,40%)),1fr))] gap-x-6 gap-y-4 in-data-compact:gap-y-2.5">
      {WIDGET_CATEGORIES.map((category) => (
        <section key={category} className="flex flex-col gap-2 in-data-compact:gap-1.5">
          <h3 className="m-0! text-[13px]! leading-[1.4] font-medium text-muted-foreground in-data-compact:px-1 in-data-compact:text-[12px]!">
            {t(`widgets.settings.categories.${category}`)}
          </h3>

          <div className="grid grid-cols-3 gap-2 in-data-compact:gap-1.5">
            {WIDGET_TYPE_NAMES.filter((type) => WIDGET_TYPES[type].category === category).map(
              (type) => (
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
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
