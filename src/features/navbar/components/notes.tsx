import { ClipboardListIcon, CopyIcon, DownloadIcon } from 'lucide-react';
import TextareaAutosize from 'react-textarea-autosize';
import { toast } from 'sonner';

import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { saveFile } from '@/utils/save-file';

import { NavbarPopup, PopupAction } from '@/features/navbar/components/navbar-popup';
import { postEvent } from '@/features/stats/api/stats';

export function Notes() {
  const t = useT();
  const notes = useSetting('navbar.notes.text');

  const title = t('navbar.widget.notes.title');

  const copy = () => {
    postEvent('feature', 'Notes copied');
    navigator.clipboard.writeText(notes);
    toast(t('toasts.notes_copied'));
  };

  const download = () => {
    postEvent('feature', 'Notes download');
    saveFile(notes, t('navbar.widget.notes.export_filename'), 'text/plain');
  };

  return (
    <NavbarPopup
      name="notes"
      icon={ClipboardListIcon}
      label={title}
      actions={
        <>
          <PopupAction label={t('quote.widget.copy')} onClick={copy} disabled={!notes}>
            <CopyIcon />
          </PopupAction>

          <PopupAction label={t('background.widget.download')} onClick={download} disabled={!notes}>
            <DownloadIcon />
          </PopupAction>
        </>
      }
    >
      <TextareaAutosize
        aria-label={title}
        className="box-border block max-h-[65vh] w-full resize-none border-0 bg-transparent px-4 pt-1 pb-4 text-[14px] leading-relaxed text-glass-foreground placeholder:text-glass-muted"
        placeholder={t('navbar.widget.notes.placeholder')}
        value={notes}
        onChange={(event) => setSetting('navbar.notes.text', event.target.value)}
        minRows={7}
      />
    </NavbarPopup>
  );
}
