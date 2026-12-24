import { cn } from 'cn';
import {
  ChevronRightIcon,
  KeyboardIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  PlusIcon,
  SettingsIcon,
  Share2Icon,
  Undo2Icon,
} from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { createElement, Fragment, type ReactElement } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';
import { setKeybindHelp, setSetupDialog } from '@/lib/ui';

import { NamedIcon } from '@/features/custom/components/recipe-icon';
import { KeyHint } from '@/features/keybinds/key-hint';
import { shiftForBrowserMenu } from '@/features/widgets/api/browser-menu';
import { findWidget } from '@/features/widgets/api/items';
import { menuContent, menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';
import { WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import { findSpace } from '@/features/widgets/editor/push';
import { editorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { useWidgetActions } from '@/features/widgets/hooks';
import { useWidgetChoices, type WidgetChoice } from '@/features/widgets/widget-types';

const startsEmpty = (id: string, type: WidgetType) => {
  const settings = findWidget(id)?.settings ?? settingsStore.getState()[type];

  return WIDGETS[type].startsEmpty?.(settings) ?? false;
};

type Props = { onAdd?: (id: string) => void; children?: ReactElement };

export function PageMenu({ onAdd, children }: Props) {
  const t = useT();
  const { add } = useWidgetActions();
  const groups = useWidgetChoices();
  const keybinds = useSetting('keybinds.enabled');
  const canUndo = useStore(widgetUndo.steps, ({ recent }) => recent > 0);

  const addToPage = (choice: WidgetChoice) => {
    const id = widgetUndo.run(() => add(choice));

    if (onAdd) {
      onAdd(id);
    } else if (startsEmpty(id, choice.type)) {
      navigate(editorPath(id));
    } else {
      findSpace(id);
    }
  };

  const openSettings = () => navigate('/settings');

  return (
    <ContextMenu.Root modal={false}>
      {children ? (
        <ContextMenu.Trigger asChild onContextMenuCapture={shiftForBrowserMenu}>
          {children}
        </ContextMenu.Trigger>
      ) : (
        <ContextMenu.Trigger
          data-page
          className="absolute inset-0"
          onContextMenuCapture={shiftForBrowserMenu}
        />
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
                {groups.map(({ category, choices }, index) => (
                  <Fragment key={category}>
                    {index > 0 && <ContextMenu.Separator className={menuSeparator} />}

                    {choices.map((choice) => (
                      <ContextMenu.Item
                        key={choice.id}
                        className={menuEntry}
                        onSelect={() => addToPage(choice)}
                      >
                        {choice.recipe ? (
                          <NamedIcon name={choice.recipeIcon} />
                        ) : (
                          createElement(choice.icon)
                        )}
                        {choice.name ?? t(choice.title)}
                      </ContextMenu.Item>
                    ))}
                  </Fragment>
                ))}

                <ContextMenu.Item
                  className={menuEntry}
                  onSelect={() => navigate('/settings/widgets/add')}
                >
                  <LayoutGridIcon />
                  {t('widgets.settings.more')}
                </ContextMenu.Item>
              </ContextMenu.SubContent>
            </ContextMenu.Portal>
          </ContextMenu.Sub>

          {!children && (
            <ContextMenu.Item className={menuEntry} onSelect={() => navigate(editorPath())}>
              <LayoutDashboardIcon />
              {t('widgets.editor.title')}
              <KeyHint action="editLayout" />
            </ContextMenu.Item>
          )}

          {canUndo && (
            <ContextMenu.Item className={menuEntry} onSelect={widgetUndo.undo}>
              <Undo2Icon />
              {t('widgets.editor.undo')}
            </ContextMenu.Item>
          )}

          {!children && (
            <ContextMenu.Item
              className={menuEntry}
              onSelect={() => setSetupDialog({ kind: 'share' })}
            >
              <Share2Icon />
              {t('setups.share.setup')}
            </ContextMenu.Item>
          )}

          <ContextMenu.Separator className={menuSeparator} />

          <ContextMenu.Item className={menuEntry} onSelect={openSettings}>
            <SettingsIcon />
            {t('app.tabs.settings')}
            <KeyHint action="settings" />
          </ContextMenu.Item>

          {!children && keybinds && (
            <ContextMenu.Item className={menuEntry} onSelect={() => setKeybindHelp(true)}>
              <KeyboardIcon />
              {t('settings.keybinds.title')}
              <KeyHint action="help" />
            </ContextMenu.Item>
          )}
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
