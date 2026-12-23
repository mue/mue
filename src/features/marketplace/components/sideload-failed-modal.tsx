import { MdClose } from 'react-icons/md';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';
import { cn } from 'cn';
import {
  closeButton,
  modalHeader,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';

export function SideloadFailedModal({
  modalClose,
  reason,
}: {
  modalClose: () => void;
  reason: string;
}) {
  const t = useT();
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>{t('modals.main.error_boundary.title')}</span>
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
      <span>{t('modals.main.addons.sideload.failed')}</span>
      <span className={subtitleStyle}>{reason}</span>
    </div>
  );
}

export default SideloadFailedModal;
