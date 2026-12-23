import type { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { cn } from 'cn';
import { closeButton, modalHeader, titleStyle } from '@/components/classes';

type Props = {
  title: ReactNode;
  onClose: () => void;
  buttonClassName?: string;
};

export function ModalHeader({ title, onClose, buttonClassName }: Props) {
  const t = useT();
  const close = t('common.actions.close');

  return (
    <div className={modalHeader}>
      <span className={titleStyle}>{title}</span>
      <Hint label={close}>
        <button
          type="button"
          className={cn(
            closeButton,
            'border-0 bg-transparent text-inherit [font:inherit]',
            buttonClassName,
          )}
          onClick={onClose}
          aria-label={close}
        >
          <XIcon />
        </button>
      </Hint>
    </div>
  );
}
