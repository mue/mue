import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { CopyPlusIcon, EllipsisIcon, SettingsIcon, Share2Icon, Trash2Icon } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { MouseEvent } from 'react';

import { useT } from '@/lib/i18n';

import {
  dropdownContent,
  menuEntry,
  menuSeparator,
} from '@/features/widgets/components/menus/menu-classes';
import { MenuTrail } from '@/features/widgets/components/menus/menu-trail';

type Props = {
  onDuplicate: () => void;
  onShare?: () => void;
  onSettings?: () => void;
  onDelete: () => void;
};

const keepFocusInMenu = (event: MouseEvent) => event.preventDefault();

export function PanelMenu({ onDuplicate, onShare, onSettings, onDelete }: Props) {
  const t = useT();
  const label = t('widgets.editor.more');

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <IconButton variant="ghost" size="sm" label={label} onMouseDown={keepFocusInMenu}>
          <EllipsisIcon />
        </IconButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className={cn(dropdownContent, 'z-110')}>
          <MenuTrail />
          <DropdownMenu.Item className={menuEntry} onSelect={onDuplicate}>
            <CopyPlusIcon />
            {t('widgets.settings.duplicate')}
          </DropdownMenu.Item>

          {onShare && (
            <DropdownMenu.Item className={menuEntry} onSelect={onShare}>
              <Share2Icon />
              {t('setups.share.widget')}
            </DropdownMenu.Item>
          )}

          {onSettings && (
            <DropdownMenu.Item className={menuEntry} onSelect={onSettings}>
              <SettingsIcon />
              {t('widgets.editor.more_settings')}
            </DropdownMenu.Item>
          )}

          <DropdownMenu.Separator className={menuSeparator} />

          <DropdownMenu.Item className={cn(menuEntry, 'text-destructive')} onSelect={onDelete}>
            <Trash2Icon />
            {t('common.actions.delete')}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
