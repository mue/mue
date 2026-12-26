import { ListXIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';

import { useT } from '@/lib/i18n';

import { useTodo } from '@/features/todo/use-todo';
import { menuEntry, menuSeparator } from '@/features/widgets/components/menus/menu-classes';
import { RenameAction } from '@/features/widgets/components/menus/rename-action';

export function TodoMenu() {
  const t = useT();
  const { completed, clearCompleted } = useTodo();

  return (
    <>
      <RenameAction />

      {completed.length > 0 && (
        <ContextMenu.Item className={menuEntry} onSelect={clearCompleted}>
          <ListXIcon />
          {t('todo.widget.clear_completed')}
        </ContextMenu.Item>
      )}

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
