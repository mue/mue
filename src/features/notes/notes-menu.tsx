import { CopyIcon, DownloadIcon, EraserIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';

import { useT } from '@/lib/i18n';

import { useNotes } from '@/features/notes/use-notes';
import { menuEntry, menuSeparator } from '@/features/widgets/components/menus/menu-classes';
import { RenameAction } from '@/features/widgets/components/menus/rename-action';

export function NotesMenu() {
  const t = useT();
  const { text, copy, download, clear } = useNotes();

  return (
    <>
      <RenameAction />

      {text && (
        <>
          <ContextMenu.Item className={menuEntry} onSelect={copy}>
            <CopyIcon />
            {t('notes.widget.copy')}
          </ContextMenu.Item>

          <ContextMenu.Item className={menuEntry} onSelect={download}>
            <DownloadIcon />
            {t('background.widget.download')}
          </ContextMenu.Item>

          <ContextMenu.Item className={menuEntry} onSelect={clear}>
            <EraserIcon />
            {t('notes.widget.clear')}
          </ContextMenu.Item>
        </>
      )}

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
