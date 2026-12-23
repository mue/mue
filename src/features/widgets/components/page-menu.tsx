import { cn } from 'cn';
import {
  ChevronRightIcon,
  LayoutDashboardIcon,
  PlusIcon,
  SettingsIcon,
  Undo2Icon,
} from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { createElement, Fragment, type ReactElement } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';

import { menuContent, menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';
import { findSpace } from '@/features/widgets/editor/push';
import { editorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { useWidgetActions } from '@/features/widgets/hooks';
import type { WidgetType } from '@/features/widgets/settings';
import {
  WIDGET_CATEGORIES,
  WIDGET_TYPE_NAMES,
  WIDGET_TYPES,
} from '@/features/widgets/widget-types';

const startsEmpty = (id: string, type: WidgetType) => {
  switch (type) {
    case 'embed':
    case 'group':
      return true;
    case 'message':
      return !getSetting('message.messages', id).some((message) => message.trim());
    case 'quicklinks':
      return getSetting('quicklinks.links', id).length === 0;
    default:
      return false;
  }
};

type Props = { onAdd?: (id: string) => void; children?: ReactElement };

export function PageMenu({ onAdd, children }: Props) {
  const t = useT();
  const { add } = useWidgetActions();
  const canUndo = useStore(widgetUndo.steps, ({ recent }) => recent > 0);

  const addToPage = (type: WidgetType) => {
    const id = widgetUndo.run(() => add(type));

    if (onAdd) {
      onAdd(id);
    } else if (startsEmpty(id, type)) {
      navigate(editorPath(id));
    } else {
      findSpace(id);
    }
  };

  const openSettings = () => navigate('/settings');

  return (
    <ContextMenu.Root modal={false}>
      {children ? (
        <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      ) : (
        <ContextMenu.Trigger data-page className="absolute inset-0" />
      )}

      <ContextMenu.Portal>
        <ContextMenu.Content className={menuContent}>
          <ContextMenu.Sub>
            <ContextMenu.SubTrigger className={cn(menuEntry, 'data-[state=open]:bg-secondary')}>
              <PlusIcon />
              {t('widgets.settings.add')}
              <ChevronRightIcon className="ms-auto text-muted-foreground rtl:rotate-180" />
            </ContextMenu.SubTrigger>

            <ContextMenu.Portal>
              <ContextMenu.SubContent className={menuContent} collisionPadding={8}>
                {WIDGET_CATEGORIES.map((category, index) => (
                  <Fragment key={category}>
                    {index > 0 && <ContextMenu.Separator className={menuSeparator} />}

                    {WIDGET_TYPE_NAMES.filter(
                      (type) => WIDGET_TYPES[type].category === category,
                    ).map((type) => (
                      <ContextMenu.Item
                        key={type}
                        className={menuEntry}
                        onSelect={() => addToPage(type)}
                      >
                        {createElement(WIDGET_TYPES[type].icon)}
                        {t(WIDGET_TYPES[type].title)}
                      </ContextMenu.Item>
                    ))}
                  </Fragment>
                ))}
              </ContextMenu.SubContent>
            </ContextMenu.Portal>
          </ContextMenu.Sub>

          {!children && (
            <ContextMenu.Item className={menuEntry} onSelect={() => navigate(editorPath())}>
              <LayoutDashboardIcon />
              {t('widgets.editor.title')}
            </ContextMenu.Item>
          )}

          {canUndo && (
            <ContextMenu.Item className={menuEntry} onSelect={widgetUndo.undo}>
              <Undo2Icon />
              {t('widgets.editor.undo')}
            </ContextMenu.Item>
          )}

          <ContextMenu.Separator className={menuSeparator} />

          <ContextMenu.Item className={menuEntry} onSelect={openSettings}>
            <SettingsIcon />
            {t('app.tabs.settings')}
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>

      {!children && (
        <button
          type="button"
          onClick={openSettings}
          className="glass-button fixed top-4 left-1/2 z-30 -translate-x-1/2 not-focus-visible:sr-only"
        >
          {t('app.tabs.settings')}
        </button>
      )}
    </ContextMenu.Root>
  );
}
