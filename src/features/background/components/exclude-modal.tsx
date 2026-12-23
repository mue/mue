import { MdClose, MdDone } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';
import EventBus from '@/lib/eventbus';
import { cn } from 'cn';
import {
  closeButton,
  modalFooter,
  modalHeader,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';

type Props = { modalClose: () => void; info: { pun?: string; category?: string } };

export function ExcludeModal({ modalClose, info }: Props) {
  const t = useT();
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

  const exclude = () => {
    const excluded: unknown[] = JSON.parse(localStorage.getItem('backgroundExclude') || '[]');
    localStorage.setItem('backgroundExclude', JSON.stringify([...excluded, info.pun].slice(-50)));
    EventBus.emit('refresh', 'background');
    modalClose();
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
      <span className={subtitleStyle}>
        {t('widgets.background.exclude_confirm', { category: info.category ?? '' })}
      </span>
      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={exclude}
          icon={<MdDone />}
          label={t('widgets.background.confirm')}
        />
      </div>
    </div>
  );
}

export default ExcludeModal;
