import { useState } from 'react';

import { field, fieldLabel, modalFooter, smallModal, subtitleStyle } from '@/components/classes';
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

      <span className={subtitleStyle}>
        {t('background.settings.source.tag.description', { count: files.length })}
      </span>

      <div className="flex flex-col gap-1.5">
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
          className={field}
        />
      </div>

      <div className={modalFooter}>
        <Button type="settings" onClick={onCancel} label={t('common.actions.cancel')} />
        <Button type="primary" onClick={confirm} label={t('common.actions.continue')} />
      </div>
    </div>
  );
}
