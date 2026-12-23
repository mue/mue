import type { ReactNode } from 'react';
import { MdClose } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { cn } from 'cn';
import {
  closeButton,
  modalFooter,
  modalHeader,
  smallModal,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';

type Props = {
  title: string;
  question?: string;
  description: string;
  icon: ReactNode;
  label: string;
  onConfirm: () => void;
  modalClose: () => void;
};

export function ConfirmModal({
  title,
  question,
  description,
  icon,
  label,
  onConfirm,
  modalClose,
}: Props) {
  const t = useT();
  const cancel = t('common.actions.cancel');

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>{title}</span>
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
      {question && <span className={titleStyle}>{question}</span>}
      <span className={subtitleStyle}>{description}</span>
      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button type="settings" onClick={onConfirm} icon={icon} label={label} />
      </div>
    </div>
  );
}
