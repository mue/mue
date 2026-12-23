import { LayoutDashboardIcon, MenuIcon, MoveIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { panelRows } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

import type { SectionProps } from '@/features/settings/settings';
import { postEvent } from '@/features/stats/api/stats';
import { COLUMNS, inColumn, reorderWidgets, useShownWidgets } from '@/features/widgets/api/items';
import { AddWidgetGrid } from '@/features/widgets/components/add-widget-grid';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { editorPath } from '@/features/widgets/editor/route';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetMap } from '@/features/widgets/options/widget-map';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import { WidgetRow } from '@/features/widgets/options/widget-row';
import { useWidgetNames } from '@/features/widgets/widget-types';

export function WidgetsSection({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const [highlighted, setHighlighted] = useState<string | null>(null);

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

  const groups = shown.filter(({ type }) => type === 'group');

  const sections = [
    ...COLUMNS.map((side) => ({
      key: side as string,
      title: t(`widgets.editor.columns.${side}`),
      items: inColumn(shown, side),
      sortable: true,
    })),
    ...groups.map((group) => ({
      key: group.id,
      title: t('widgets.editor.in_group', { name: nameOf(group.id) }),
      items: inColumn(shown, group.id),
      sortable: true,
    })),
    {
      key: 'free',
      title: t('widgets.settings.free'),
      items: shown.filter(({ position }) => position !== null),
      sortable: false,
    },
  ].filter(({ items }) => items.length > 0);

  const open = (widget: string) => onSubSectionChange(widget, sectionName);

  return (
    <>
      <Header title={t('widgets.settings.title')} description={t('widgets.settings.description')}>
        <Button
          onClick={() => navigate(editorPath())}
          icon={<MoveIcon />}
          label={t('widgets.editor.title')}
        />
      </Header>

      <WidgetMap highlighted={highlighted} onOpen={open} />

      {shown.length === 0 && (
        <EmptyState
          icon={<LayoutDashboardIcon />}
          title={t('widgets.settings.empty.title')}
          description={t('widgets.settings.empty.description')}
        />
      )}

      {sections.map(({ key, title, items, sortable }) => (
        <section key={key} className="flex flex-col gap-2.5">
          <Group title={title} />

          <Sortable
            items={items}
            getId={(item) => item.id}
            onChange={(next) => {
              reorderWidgets(next);
              postEvent('setting', 'Widget order');
            }}
          >
            <ul className={panelRows}>
              {items.map((item) => (
                <WidgetRow
                  key={item.id}
                  item={item}
                  name={nameOf(item.id)}
                  placement={
                    item.position
                      ? t(`widgets.editor.anchors.${ANCHOR_KEYS[item.position.anchor]}`)
                      : undefined
                  }
                  sortable={sortable && items.length > 1}
                  onOpen={() => open(item.id)}
                  onRemove={() => remove(item.id)}
                  onHighlight={setHighlighted}
                />
              ))}
            </ul>
          </Sortable>
        </section>
      ))}

      <Group>
        <Row
          icon={<MenuIcon />}
          title={t('navbar.settings.title')}
          onClick={() => open('navbar')}
        />
      </Group>

      <section className="flex flex-col gap-2.5">
        <Group title={t('widgets.settings.add')} />
        <AddWidgetGrid onAdd={open} />
      </section>
    </>
  );
}
