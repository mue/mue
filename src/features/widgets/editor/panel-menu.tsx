import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { CopyPlusIcon, EllipsisIcon, Share2Icon, Trash2Icon } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import {
  dropdownContent,
  menuEntry,
  menuSeparator,
} from '@/features/widgets/components/menu-classes';

type Props = { onDuplicate: () => void; onShare?: () => void; onDelete: () => void };

export function PanelMenu({ onDuplicate, onShare, onDelete }: Props) {
  const t = useT();
  const label = t('widgets.editor.more');

  return (
    <DropdownMenu.Root modal={false}>
      <Hint label={label}>
        <DropdownMenu.Trigger asChild>
          <IconButton variant="ghost" size="sm" label={label}>
            <EllipsisIcon />
          </IconButton>
        </DropdownMenu.Trigger>
      </Hint>

      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className={cn(dropdownContent, 'z-110')}>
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
