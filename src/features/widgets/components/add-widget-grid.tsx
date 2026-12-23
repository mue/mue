import { cn } from 'cn';
import { createElement } from 'react';

import { panel } from '@/components/classes';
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
    <div
      className={cn(
        panel,
        'grid grid-cols-4 gap-x-2 gap-y-4 p-3 max-md:grid-cols-2 in-data-compact:grid-cols-2 in-data-compact:gap-x-1 in-data-compact:gap-y-3 in-data-compact:bg-transparent in-data-compact:p-0 in-data-compact:ring-0',
      )}
    >
      {WIDGET_CATEGORIES.map((category) => (
        <section key={category} className="flex min-w-0 flex-col gap-0.5">
          <h3 className="m-0! px-2.5 py-1 text-[12px]! leading-[1.4] font-medium text-muted-foreground">
            {t(`widgets.settings.categories.${category}`)}
          </h3>

          {WIDGET_TYPE_NAMES.filter((type) => WIDGET_TYPES[type].category === category).map(
            (type) => (
              <button
                key={type}
                type="button"
                onClick={() => onAdd(add(type))}
                className="group/add flex cursor-pointer items-center gap-2.5 rounded-[8px] border-0 bg-transparent px-2.5 py-2 text-start text-[14px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring in-data-compact:text-[13px]"
              >
                {createElement(WIDGET_TYPES[type].icon, {
                  className:
                    'shrink-0 text-[16px] text-muted-foreground transition-colors duration-150 group-hover/add:text-brand-ink',
                })}
                {t(WIDGET_TYPES[type].title)}
              </button>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
