import { LayoutDashboardIcon, MoveIcon } from 'lucide-react';
import { createElement, useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { subtitleStyle, titleStyle } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { SortableRow, sortableRows } from '@/components/settings/sortable-row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

import type { SectionProps } from '@/features/settings/settings';
import { postEvent } from '@/features/stats/api/stats';
import { reorderWidgets, useShownWidgets } from '@/features/widgets/api/items';
import { AddWidgetGrid } from '@/features/widgets/components/add-widget-grid';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { editorPath } from '@/features/widgets/editor/route';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES, useWidgetNames } from '@/features/widgets/widget-types';

export function WidgetsSection({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const [id, subSection = null] = currentSubSection?.split('/') ?? [];
  const current = shown.find((item) => item.id === id);
  const missing = Boolean(id) && !current;

  useEffect(() => {
    if (missing) {
      navigate('/settings/widgets', { replace: true });
    }
  }, [missing]);

  if (current) {
    return (
      <WidgetOptions
        item={current}
        subSection={subSection}
        onSubSectionChange={(next) =>
          onSubSectionChange(next ? `${current.id}/${next}` : current.id, sectionName)
        }
      />
    );
  }

  const placement = ({ position }: WidgetItem) => {
    return position
      ? `${t(`widgets.editor.anchors.${ANCHOR_KEYS[position.anchor]}`)} • ${position.x}, ${position.y}`
      : t('widgets.editor.column');
  };

  return (
    <>
      <Header title={t('widgets.settings.title')} report={false}>
        <Button
          type="settings"
          onClick={() => navigate(editorPath())}
          icon={<MoveIcon />}
          label={t('widgets.editor.title')}
        />
      </Header>

      <span className={subtitleStyle}>{t('widgets.settings.description')}</span>

      {shown.length === 0 && (
        <EmptyState
          icon={<LayoutDashboardIcon />}
          title={t('widgets.settings.empty.title')}
          description={t('widgets.settings.empty.description')}
        />
      )}

      <Sortable
        items={shown}
        getId={(item) => item.id}
        onChange={(next) => {
          reorderWidgets(next);
          postEvent('setting', 'Widget order');
        }}
      >
        <ul className={sortableRows}>
          {shown.map((item) => (
            <SortableRow
              key={item.id}
              id={item.id}
              icon={createElement(WIDGET_TYPES[item.type].icon, {
                className: 'text-[22px] text-glass-muted',
              })}
              title={nameOf(item.id)}
              url={placement(item)}
              onEdit={() => onSubSectionChange(item.id, sectionName)}
              onRemove={() => remove(item.id)}
            />
          ))}
        </ul>
      </Sortable>

      <div className="flex flex-col gap-4 pb-8">
        <span className={titleStyle}>{t('widgets.settings.add')}</span>
        <AddWidgetGrid onAdd={(added) => onSubSectionChange(added, sectionName)} />
      </div>
    </>
  );
}
