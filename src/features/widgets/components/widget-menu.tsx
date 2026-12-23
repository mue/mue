import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';
import { cn } from 'cn';
import { CopyPlusIcon, PencilIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import type { ReactElement } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';

import { editorPath, isEditorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { useWidgetActions } from '@/features/widgets/hooks';

export const menuEntry = cn(menuItem, '[&_svg]:size-4 [&_svg]:shrink-0');

type Props = { id: string; onEdit?: () => void; children: ReactElement };

export function WidgetMenu({ id, onEdit, children }: Props) {
  const t = useT();
  const { duplicate, remove } = useWidgetActions();
  const canUndo = useStore(widgetUndo.steps, ({ past }) => past.length > 0);

  const copy = () => {
    const created = widgetUndo.run(() => duplicate(id));

    if (created && isEditorPath(window.location.hash.slice(1))) {
      navigate(editorPath(created), { replace: true });
    }
  };

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content className={cn(menuSurface, menuList, 'min-w-40')}>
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

          <ContextMenu.Item className={menuEntry} disabled={!canUndo} onSelect={widgetUndo.undo}>
            <Undo2Icon />
            {t('widgets.editor.undo')}
          </ContextMenu.Item>

          <ContextMenu.Separator className="mx-1.5 my-1 h-px bg-border" />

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
