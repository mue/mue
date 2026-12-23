import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n';
import { setDefaultSettings } from '@/features/settings/api/default';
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
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

  const reset = () => {
    variables.stats.postEvent('setting', 'Reset');
    setDefaultSettings(true);
    window.location.reload();
  };

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>
          {t('modals.main.settings.sections.advanced.reset_modal.title')}
        </span>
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
      <span className={titleStyle}>
        {t('modals.main.settings.sections.advanced.reset_modal.question')}
      </span>
      <span className={subtitleStyle}>
        {t('modals.main.settings.sections.advanced.reset_modal.information')}
      </span>
      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={reset}
          icon={<MdRestartAlt />}
          label={t('modals.main.settings.buttons.reset')}
        />
      </div>
    </div>
  );
}

export default ResetModal;
