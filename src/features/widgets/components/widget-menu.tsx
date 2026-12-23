import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';
import { cn } from 'cn';
import { PencilIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import type { ReactElement } from 'react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';

import { widgetUndo } from '@/features/widgets/editor/undo';
import { useWidgetActions } from '@/features/widgets/hooks';

const item = cn(menuItem, '[&_svg]:size-4 [&_svg]:shrink-0');

type Props = { id: string; onEdit?: () => void; children: ReactElement };

export function WidgetMenu({ id, onEdit, children }: Props) {
  const t = useT();
  const { remove } = useWidgetActions();
  const canUndo = useStore(widgetUndo.steps, ({ past }) => past.length > 0);

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content className={cn(menuSurface, menuList, 'min-w-40')}>
          {onEdit && (
            <ContextMenu.Item className={item} onSelect={onEdit}>
              <PencilIcon />
              {t('common.actions.edit')}
            </ContextMenu.Item>
          )}

          <ContextMenu.Item className={item} disabled={!canUndo} onSelect={widgetUndo.undo}>
            <Undo2Icon />
            {t('widgets.editor.undo')}
          </ContextMenu.Item>

          <ContextMenu.Separator className="mx-1.5 my-1 h-px bg-border" />

          <ContextMenu.Item
            className={cn(item, 'text-destructive')}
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
