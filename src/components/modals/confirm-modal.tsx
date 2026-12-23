import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { modalFooter, smallModal, subtitleStyle, titleStyle } from '@/components/classes';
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
      {question && <span className={titleStyle}>{question}</span>}
      <span className={subtitleStyle}>{description}</span>

      <div className={modalFooter}>
        <Button type="secondary" onClick={modalClose} icon={<XIcon />} label={cancel} />
        <Button type="settings" onClick={onConfirm} icon={icon} label={label} />
      </div>
    </div>
  );
}
