import { LayoutDashboardIcon, MenuIcon, MoveIcon } from 'lucide-react';
import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { panelRows } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

import type { SectionProps } from '@/features/settings/settings';
import { columnOf, isSide, useShownWidgets } from '@/features/widgets/api/items';
import { AddWidgetGrid } from '@/features/widgets/components/add-widget-grid';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { editorPath } from '@/features/widgets/editor/route';
import { useWidgetActions } from '@/features/widgets/hooks';
import { LayoutIdeas } from '@/features/widgets/options/layout-ideas';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import { WidgetRow } from '@/features/widgets/options/widget-row';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames, WIDGET_CATEGORIES, WIDGET_TYPES } from '@/features/widgets/widget-types';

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

  const items = WIDGET_CATEGORIES.flatMap((category) => {
    return shown.filter(({ type }) => WIDGET_TYPES[type].category === category);
  });

  const placementOf = (item: WidgetItem) => {
    if (item.position) {
      return t(`widgets.editor.anchors.${ANCHOR_KEYS[item.position.anchor]}`);
    }

    const column = columnOf(item);

    return isSide(column)
      ? t(`widgets.editor.columns.${column}`)
      : t('widgets.editor.in_group', { name: nameOf(column) });
  };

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

      <Group>
        <Row
          icon={<MenuIcon />}
          title={t('navbar.settings.title')}
          description={t('navbar.settings.description')}
          onClick={() => open('navbar')}
        />
      </Group>

      {items.length === 0 && (
        <EmptyState
          icon={<LayoutDashboardIcon />}
          title={t('widgets.settings.empty.title')}
          description={t('widgets.settings.empty.description')}
        />
      )}

      {items.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <Group title={t('widgets.settings.on_page')} />

          <ul className={panelRows}>
            {items.map((item) => (
              <WidgetRow
                key={item.id}
                item={item}
                name={nameOf(item.id)}
                placement={placementOf(item)}
                onOpen={() => open(item.id)}
                onRemove={() => remove(item.id)}
              />
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <Group title={t('widgets.settings.add')} />
        <AddWidgetGrid onAdd={open} />
      </section>

      <LayoutIdeas />
    </>
  );
}
