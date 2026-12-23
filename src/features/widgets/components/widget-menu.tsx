import { cn } from 'cn';
import { CopyPlusIcon, PencilIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import type { ReactElement, ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { uiStore } from '@/lib/ui';

import { menuContent, menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';
import { editorPath, isEditorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { useWidgetActions } from '@/features/widgets/hooks';

type Props = { id: string; onEdit?: () => void; actions?: ReactNode; children: ReactElement };

export function WidgetMenu({ id, onEdit, actions, children }: Props) {
  const t = useT();
  const { duplicate, remove } = useWidgetActions();
  const canUndo = useStore(widgetUndo.steps, ({ recent }) => recent > 0);

  const copy = () => {
    const created = widgetUndo.run(() => duplicate(id));

    if (created && isEditorPath(window.location.hash.slice(1))) {
      navigate(editorPath(created), { replace: true });
    }
  };

  const keepFocus = (event: Event) => {
    if (uiStore.getState().renaming === id) {
      event.preventDefault();
    }
  };

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content className={menuContent} onCloseAutoFocus={keepFocus}>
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
