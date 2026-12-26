import { ContextMenu } from 'radix-ui';

import { useWidgetScope } from '@/lib/settings';

import { menuSeparator } from '@/features/widgets/components/menus/menu-classes';
import { RenameAction } from '@/features/widgets/components/menus/rename-action';
import { widgetElement } from '@/features/widgets/editor/measure';

export function CardMenu() {
  const id = useWidgetScope();
  const renamable = id !== null && widgetElement(id)?.querySelector('[data-card-title]');

  if (!renamable) {
    return null;
  }

  return (
    <>
      <RenameAction />
      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
