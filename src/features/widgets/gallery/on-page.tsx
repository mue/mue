import { LayoutDashboardIcon } from 'lucide-react';
import { useState } from 'react';

import { Group } from '@/components/settings/group';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

import { useShownWidgets } from '@/features/widgets/api/items';
import { isPair } from '@/features/widgets/api/pairs';
import { WidgetIcon } from '@/features/widgets/components/widget-icon';
import { WIDGET_CATEGORIES } from '@/features/widgets/define';
import { WIDGETS } from '@/features/widgets/definitions';
import { useWidgetNames } from '@/features/widgets/widget-types';

const MOST = 12;

const chip =
  'flex h-9 max-w-[200px] cursor-pointer items-center gap-2 rounded-(--radius-control) border-0 bg-card px-3 text-[13px] font-medium text-foreground ring-1 ring-border transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring';

export function OnPage({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();

  const [expanded, setExpanded] = useState(false);

  const items = WIDGET_CATEGORIES.flatMap((category) => {
    return shown.filter((item) => WIDGETS[item.type].category === category && !isPair(shown, item));
  });

  const collapses = items.length > MOST;
  const visible = collapses && !expanded ? items.slice(0, MOST - 1) : items;

  return (
    <section className="flex flex-col gap-2.5">
      <Group title={t('widgets.settings.on_page')} />

      {items.length === 0 ? (
        <EmptyState
          icon={<LayoutDashboardIcon />}
          title={t('widgets.settings.empty.title')}
          description={t('widgets.settings.empty.description')}
        />
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {visible.map((item) => (
            <li key={item.id} className="min-w-0">
              <button type="button" onClick={() => onOpen(item.id)} className={chip}>
                <WidgetIcon item={item} className="shrink-0 text-[15px] text-muted-foreground" />
                <span className="truncate">{nameOf(item.id)}</span>
              </button>
            </li>
          ))}

          {collapses && (
            <li>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
                className={`${chip} text-muted-foreground`}
              >
                {expanded
                  ? t('widgets.settings.fewer')
                  : t('widgets.settings.more_chips', { count: items.length - visible.length })}
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
