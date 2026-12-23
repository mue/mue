import { useState } from 'react';
import { MdClose } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import {
  modalFooter,
  modalHeader,
  modalInput,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';
import { cn } from 'cn';

type Props = { files: File[]; onConfirm: (folder: string) => void; onCancel: () => void };

export function FolderTaggingModal({ files, onConfirm, onCancel }: Props) {
  const t = useT();
  const [folder, setFolder] = useState('');
  const confirm = () => onConfirm(folder.trim());

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>{t('background.settings.source.tag.title')}</span>
        <button
          type="button"
          className="grid cursor-pointer place-items-center rounded-[12px] border-none bg-transparent p-[0.5em] text-glass-foreground outline-none transition duration-500 hover:bg-modal-active [&_svg]:text-[2em]"
          onClick={onCancel}
          aria-label={t('common.actions.cancel')}
        >
          <MdClose />
        </button>
      </div>
      <div className="p-5">
        <p className={cn(subtitleStyle, 'mb-5')}>
          {t('background.settings.source.tag.description', {
            count: files.length,
          })}
        </p>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="folder-name"
            className="text-[12px] font-medium tracking-[0.5px] text-glass-muted uppercase"
          >
            {t('background.settings.source.tag.folder_name')}
          </label>
          <input
            id="folder-name"
            type="text"
            placeholder={t('background.settings.source.tag.folder_placeholder')}
            value={folder}
            onChange={(event) => setFolder(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') confirm();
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

export default FolderTaggingModal;
