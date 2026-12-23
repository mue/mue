import type { ReactNode } from 'react';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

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
      <ModalHeader title={title} onClose={modalClose} />

      <div className="flex flex-col gap-1">
        {question && <span className="text-[14px] font-medium text-foreground">{question}</span>}
        <span className={subtitleStyle}>{description}</span>
      </div>

      <div className={modalFooter}>
        <Button onClick={modalClose} label={cancel} />
        <Button type="destructive" onClick={onConfirm} icon={icon} label={label} />
      </div>
    </div>
  );
}
