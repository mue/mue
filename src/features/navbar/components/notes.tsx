import { MdAssignment, MdContentCopy, MdDownload, MdPushPin } from 'react-icons/md';
import { toast } from 'react-toastify';
import { Textarea } from '@/components/settings/controls/textarea';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setSetting, useSetting } from '@/lib/settings';
import { saveFile } from '@/utils/save-file';
import { Hint } from '@/components/ui/hint';
import { NavbarPopup, PopupTitle, popupButton } from '@/features/navbar/components/navbar-popup';

export function Notes() {
  const t = useT();
  const notes = useSetting('notes');
  const pinned = useSetting('notesPinned');

  const pin = () => {
    variables.stats.postEvent('feature', 'Notes pin');
    setSetting('notesPinned', !pinned);
  };

  const copy = () => {
    variables.stats.postEvent('feature', 'Notes copied');
    navigator.clipboard.writeText(notes);
    toast(t('toasts.notes'));
  };

  const download = () => {
    if (!notes) return;
    variables.stats.postEvent('feature', 'Notes download');
    saveFile(notes, t('widgets.navbar.notes.export_filename'), 'text/plain');
  };

  return (
    <NavbarPopup icon={MdAssignment} label={t('widgets.navbar.notes.title')} pinned={pinned}>
      <div className="flex flex-col gap-[15px]">
        <PopupTitle icon={MdAssignment}>{t('widgets.navbar.notes.title')}</PopupTitle>
        <div className="flex gap-2.5">
          <Hint label={t('widgets.navbar.todo.pin')}>
            <button className={popupButton} onClick={pin}>
              <MdPushPin />
            </button>
          </Hint>
          <Hint label={t('widgets.quote.copy')}>
            <button className={popupButton} onClick={copy} disabled={!notes}>
              <MdContentCopy />
            </button>
          </Hint>
          <Hint label={t('widgets.background.download')}>
            <button className={popupButton} onClick={download} disabled={!notes}>
              <MdDownload />
            </button>
          </Hint>
        </div>
        <Textarea
          className="glass! max-h-[65vh]! w-[200px]! rounded-[12px]! border-none! p-[15px]! placeholder:text-[#636e72]!"
          placeholder={t('widgets.navbar.notes.placeholder')}
          value={notes}
          onChange={(event) => setSetting('notes', event.target.value)}
          minRows={5}
        />
      </div>
    </NavbarPopup>
  );
}
