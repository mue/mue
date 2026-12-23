import { menuList, menuSurface } from '@mue/ui/menu-styles';
import { cn } from 'cn';
import { LayoutDashboardIcon, Undo2Icon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';

import { menuEntry } from '@/features/widgets/components/widget-menu';
import { editorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';

export function PageMenu() {
  const t = useT();
  const canUndo = useStore(widgetUndo.steps, ({ past }) => past.length > 0);

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger data-page className="absolute inset-0" />

      <ContextMenu.Portal>
        <ContextMenu.Content className={cn(menuSurface, menuList, 'min-w-40')}>
          <ContextMenu.Item className={menuEntry} onSelect={() => navigate(editorPath())}>
            <LayoutDashboardIcon />
            {t('widgets.editor.title')}
          </ContextMenu.Item>

          <ContextMenu.Item className={menuEntry} disabled={!canUndo} onSelect={widgetUndo.undo}>
            <Undo2Icon />
            {t('widgets.editor.undo')}
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
