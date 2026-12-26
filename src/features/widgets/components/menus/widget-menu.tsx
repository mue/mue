import { cn } from 'cn';
import { CopyPlusIcon, PencilIcon, Share2Icon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { useRef, type ReactElement, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { setSetupDialog, uiStore } from '@/lib/ui';

import { shiftForBrowserMenu } from '@/features/widgets/api/browser-menu';
import { findWidget } from '@/features/widgets/api/items/read';
import {
  menuContent,
  menuEntry,
  menuSeparator,
} from '@/features/widgets/components/menus/menu-classes';
import { MenuTrail } from '@/features/widgets/components/menus/menu-trail';
import { editorPath, isEditorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import { useWidgetActions } from '@/features/widgets/hooks';
import { isButton } from '@/features/widgets/registry/registry';

type Props = { id: string; onEdit?: () => void; actions?: ReactNode; children: ReactElement };

export function WidgetMenu({ id, onEdit, actions, children }: Props) {
  const t = useT();
  const { duplicate, remove } = useWidgetActions();
  const type = findWidget(id)?.type;
  const usedKeyboard = useRef(false);
  const canUndo = useStore(widgetUndo.steps, ({ recent }) => recent > 0);

  const copy = () => {
    const created = widgetUndo.run(() => duplicate(id));

    if (created && isEditorPath(window.location.hash.slice(1))) {
      navigate(editorPath(created), { replace: true });
    }
  };

  const keepFocus = (event: Event) => {
    if (uiStore.getState().renaming === id || !usedKeyboard.current) {
      event.preventDefault();
    }

    usedKeyboard.current = false;
  };

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild onContextMenuCapture={shiftForBrowserMenu}>
        {children}
      </ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content
          className={menuContent}
          onKeyDown={() => {
            usedKeyboard.current = true;
          }}
          onPointerMove={() => {
            usedKeyboard.current = false;
          }}
          onCloseAutoFocus={keepFocus}
        >
          <MenuTrail />
          {actions}

          {onEdit && (
            <ContextMenu.Item className={menuEntry} onSelect={onEdit}>
              <PencilIcon />
              {t('common.actions.edit')}
            </ContextMenu.Item>
          )}

          <ContextMenu.Item className={menuEntry} onSelect={copy}>
            <CopyPlusIcon />
            {t('widgets.settings.duplicate')}
          </ContextMenu.Item>

          {type && !isButton(type) && (
            <ContextMenu.Item
              className={menuEntry}
              onSelect={() => setSetupDialog({ kind: 'share', widget: id })}
            >
              <Share2Icon />
              {t('setups.share.widget')}
            </ContextMenu.Item>
          )}

          {canUndo && (
            <ContextMenu.Item className={menuEntry} onSelect={widgetUndo.undo}>
              <Undo2Icon />
              {t('widgets.editor.undo')}
            </ContextMenu.Item>
          )}

          <ContextMenu.Separator className={menuSeparator} />

          <ContextMenu.Item
            className={cn(menuEntry, 'text-destructive')}
            onSelect={() => widgetUndo.run(() => remove(id))}
          >
            <Trash2Icon />
            {t('common.actions.delete')}
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
