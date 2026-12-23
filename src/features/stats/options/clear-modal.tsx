import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';
import { cn } from 'cn';
import {
  closeButton,
  modalFooter,
  modalHeader,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';

export function ClearModal({
  modalClose,
  resetStats,
}: {
  modalClose: () => void;
  resetStats: () => void;
}) {
  const t = useT();
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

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
        {t('modals.main.settings.sections.stats.clear_modal.question')}
      </span>
      <span className={subtitleStyle}>
        {t('modals.main.settings.sections.stats.clear_modal.information')}
      </span>
      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={resetStats}
          icon={<MdRestartAlt />}
          label={t('modals.main.settings.buttons.reset')}
        />
      </div>
    </div>
  );
}

export default ClearModal;
