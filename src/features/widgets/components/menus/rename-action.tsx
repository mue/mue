import { TextCursorInputIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';

import { useT } from '@/lib/i18n';
import { useWidgetScope } from '@/lib/settings';
import { setRenaming } from '@/lib/ui';

import { menuEntry } from '@/features/widgets/components/menus/menu-classes';

export function RenameAction() {
  const t = useT();
  const id = useWidgetScope();

  return (
    <ContextMenu.Item className={menuEntry} onSelect={() => setRenaming(id)}>
      <TextCursorInputIcon />
      {t('widgets.settings.rename')}
    </ContextMenu.Item>
  );
}
