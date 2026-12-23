import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { setAppState } from '@/lib/app-state';
import { setSetting } from '@/lib/settings';
import { browserLanguage } from '@/lib/settings/init';
import { flushStorage, resetStorage } from '@/lib/storage/persisted';
import { cn } from 'cn';
import {
  closeButton,
  modalFooter,
  modalHeader,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';

export function ResetModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();
  const cancel = t('common.actions.cancel');

  const reset = async () => {
    postEvent('setting', 'Reset');
    resetStorage();
    setSetting('app.language', browserLanguage());
    setAppState({ showWelcome: false, defaultPacksPending: true });
    await flushStorage();
    window.location.reload();
  };

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>{t('settings.advanced.reset.title')}</span>
        <Hint label={cancel}>
          <button
            type="button"
            className={cn(closeButton, 'border-0 bg-transparent text-inherit [font:inherit]')}
            onClick={modalClose}
            aria-label={cancel}
          >
            <MdClose />
          </button>
        </Hint>
      </div>
      <span className={titleStyle}>{t('settings.advanced.reset.question')}</span>
      <span className={subtitleStyle}>{t('settings.advanced.reset.information')}</span>
      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={reset}
          icon={<MdRestartAlt />}
          label={t('common.actions.reset')}
        />
      </div>
    </div>
  );
}

export default ResetModal;
