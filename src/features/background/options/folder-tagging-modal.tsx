import { cn } from 'cn';
import { useState } from 'react';

import { modalFooter, modalInput, smallModal, subtitleStyle } from '@/components/classes';
import { fieldLabel } from '@/components/settings/controls/control';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

type Props = { files: File[]; onConfirm: (folder: string) => void; onCancel: () => void };

export function FolderTaggingModal({ files, onConfirm, onCancel }: Props) {
  const t = useT();

  const [folder, setFolder] = useState('');

  const confirm = () => onConfirm(folder.trim());

  return (
    <div className={smallModal}>
      <ModalHeader title={t('background.settings.source.tag.title')} onClose={onCancel} />

      <div className="p-5">
        <p className={cn(subtitleStyle, 'mb-5')}>
          {t('background.settings.source.tag.description', {
            count: files.length,
          })}
        </p>

        <div className="flex flex-col gap-2">
          <label htmlFor="folder-name" className={fieldLabel}>
            {t('background.settings.source.tag.folder_name')}
          </label>

          <input
            id="folder-name"
            type="text"
            placeholder={t('background.settings.source.tag.folder_placeholder')}
            value={folder}
            onChange={(event) => setFolder(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                confirm();
              }
            }}
            autoFocus
            className={cn(modalInput, 'text-[14px] transition-all duration-200')}
          />
        </div>
      </div>

      <div className={modalFooter}>
        <Button type="settings" onClick={onCancel} label={t('common.actions.cancel')} />
        <Button type="settings" onClick={confirm} label={t('common.actions.continue')} />
      </div>
    </div>
  );
}
