import { MdAssignment, MdContentCopy, MdDownload, MdPushPin } from 'react-icons/md';
import { toast } from 'react-toastify';
import { Textarea } from '@/components/settings/controls/textarea';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { saveFile } from '@/utils/save-file';
import { Hint } from '@/components/ui/hint';
import { NavbarPopup, PopupTitle, popupButton } from '@/features/navbar/components/navbar-popup';

export function Notes() {
  const t = useT();
  const notes = useSetting('navbar.notes.text');
  const pinned = useSetting('navbar.notes.pinned');

  const pin = () => {
    postEvent('feature', 'Notes pin');
    setSetting('navbar.notes.pinned', !pinned);
  };

  const copy = () => {
    postEvent('feature', 'Notes copied');
    navigator.clipboard.writeText(notes);
    toast(t('toasts.notes_copied'));
  };

  const download = () => {
    if (!notes) return;
    postEvent('feature', 'Notes download');
    saveFile(notes, t('navbar.widget.notes.export_filename'), 'text/plain');
  };

  return (
    <NavbarPopup icon={MdAssignment} label={t('navbar.widget.notes.title')} pinned={pinned}>
      <div className="flex flex-col gap-[15px]">
        <PopupTitle icon={MdAssignment}>{t('navbar.widget.notes.title')}</PopupTitle>
        <div className="flex gap-2.5">
          <Hint label={t('navbar.widget.todo.pin')}>
            <button className={popupButton} onClick={pin}>
              <MdPushPin />
            </button>
          </Hint>
          <Hint label={t('quote.widget.copy')}>
            <button className={popupButton} onClick={copy} disabled={!notes}>
              <MdContentCopy />
            </button>
          </Hint>
          <Hint label={t('background.widget.download')}>
            <button className={popupButton} onClick={download} disabled={!notes}>
              <MdDownload />
            </button>
          </Hint>
        </div>
        <Textarea
          className="glass! max-h-[65vh]! w-[200px]! rounded-[12px]! border-none! p-[15px]! placeholder:text-[#636e72]!"
          placeholder={t('navbar.widget.notes.placeholder')}
          value={notes}
          onChange={(event) => setSetting('navbar.notes.text', event.target.value)}
          minRows={5}
        />
      </div>
    </NavbarPopup>
  );
}
