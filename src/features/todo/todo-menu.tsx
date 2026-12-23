import { ListXIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { toast } from 'sonner';

import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';

export function TodoMenu() {
  const t = useT();
  const items = useSetting('todo.items');
  const { setSetting } = useSettingActions();

  if (!items.some(({ done }) => done)) {
    return null;
  }

  const clear = () => {
    setSetting(
      'todo.items',
      items.filter(({ done }) => !done),
    );

    toast(t('toasts.todo_cleared'), {
      action: {
        label: t('widgets.editor.undo'),
        onClick: () => setSetting('todo.items', items),
      },
    });
  };

  return (
    <>
      <ContextMenu.Item className={menuEntry} onSelect={clear}>
        <ListXIcon />
        {t('todo.widget.clear_completed')}
      </ContextMenu.Item>

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
