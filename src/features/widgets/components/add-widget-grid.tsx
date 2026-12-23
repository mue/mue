import { cn } from 'cn';
import { createElement } from 'react';

import { panel } from '@/components/classes';
import { useT } from '@/lib/i18n';

import { useWidgetActions } from '@/features/widgets/hooks';
import { WIDGET_CHOICES } from '@/features/widgets/widget-types';

export function AddWidgetGrid({ onAdd }: { onAdd: (id: string) => void }) {
  const t = useT();
  const { add } = useWidgetActions();

  return (
    <div className={cn(panel, 'grid grid-cols-4 gap-x-2 gap-y-4 p-3 max-md:grid-cols-2')}>
      {WIDGET_CHOICES.map(({ category, choices }) => (
        <section key={category} className="flex min-w-0 flex-col gap-0.5">
          <h3 className="m-0! px-2.5 py-1 text-[12px]! leading-[1.4] font-medium text-muted-foreground">
            {t(`widgets.settings.categories.${category}`)}
          </h3>

          {choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onAdd(add(choice))}
              className="group/add flex cursor-pointer items-center gap-2.5 rounded-[8px] border-0 bg-transparent px-2.5 py-2 text-start text-[14px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              {createElement(choice.icon, {
                className:
                  'shrink-0 text-[16px] text-muted-foreground transition-colors duration-150 group-hover/add:text-brand-ink',
              })}
              {t(choice.title)}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
