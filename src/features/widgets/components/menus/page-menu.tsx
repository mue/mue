import {
  KeyboardIcon,
  LayoutDashboardIcon,
  PauseIcon,
  PlayIcon,
  SettingsIcon,
  Share2Icon,
  Undo2Icon,
} from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import type { ReactElement } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { setKeybindHelp, setSetupDialog, setVideoPaused } from '@/lib/ui';

import { useVideoPaused } from '@/features/background/hooks/use-video-paused';
import { shownBackground } from '@/features/background/state';
import { KeyHint } from '@/features/keybinds/key-hint';
import { shiftForBrowserMenu } from '@/features/widgets/api/browser-menu';
import { findWidget } from '@/features/widgets/api/items/read';
import { AddMenu } from '@/features/widgets/components/menus/add-menu';
import {
  menuContent,
  menuEntry,
  menuSeparator,
} from '@/features/widgets/components/menus/menu-classes';
import { MenuTrail } from '@/features/widgets/components/menus/menu-trail';
import { pointOut } from '@/features/widgets/components/menus/point-out';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { editorPath, useEditorRoute } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';
import type { WidgetChoice } from '@/features/widgets/registry/widget-types';

const SHOWN_FOR = 6000;

const startsEmpty = (id: string, type: WidgetType) => {
  const settings = findWidget(id)?.settings ?? settingsStore.getState()[type];

  return WIDGETS[type].startsEmpty?.(settings) ?? false;
};

type Props = { onAdd?: (id: string) => void; children?: ReactElement };

export function PageMenu({ onAdd, children }: Props) {
  const t = useT();
  const { add } = useWidgetActions();
  const keybinds = useSetting('keybinds.enabled');
  const background = useSetting('background.enabled');
  const video = useStore(shownBackground, ({ data }) => Boolean(data?.video));
  const paused = useVideoPaused();
  const { open: editing } = useEditorRoute();
  const canUndo = useStore(widgetUndo.steps, ({ recent }) => recent > 0);

  const addToPage = (choice: WidgetChoice) => {
    const id = widgetUndo.run(() => add(choice));

    if (onAdd) {
      onAdd(id);
    } else if (startsEmpty(id, choice.type)) {
      navigate(editorPath(id));
    } else {
      findSpace(id);
      pointOut(id);

      toast(t('widgets.editor.added', { name: choice.name ?? t(choice.title) }), {
        duration: SHOWN_FOR,
        action: { label: t('widgets.editor.open_options'), onClick: () => openOptions(id) },
      });
    }
  };

  const openOptions = (id: string) => {
    if (findWidget(id)) {
      navigate(editorPath(id));
    }
  };

  const pausable = background && video && !children;
  const pauseLabel = t(paused ? 'background.widget.menu.play' : 'background.widget.menu.pause');

  const togglePaused = () => setVideoPaused(!paused);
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
          <MenuTrail />
          <AddMenu onAdd={addToPage} />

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

          {pausable && (
            <ContextMenu.Item className={menuEntry} onSelect={togglePaused}>
              {paused ? <PlayIcon /> : <PauseIcon />}
              {pauseLabel}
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
          inert={editing}
          onClick={openSettings}
          className="glass-button fixed top-4 left-1/2 z-30 -translate-x-1/2 not-focus-visible:sr-only"
        >
          {t('app.tabs.settings')}
        </button>
      )}

      {pausable && (
        <button
          type="button"
          inert={editing}
          onClick={togglePaused}
          className="glass-button fixed top-4 left-1/2 z-30 -translate-x-1/2 not-focus-visible:sr-only"
        >
          {pauseLabel}
        </button>
      )}
    </ContextMenu.Root>
  );
}
