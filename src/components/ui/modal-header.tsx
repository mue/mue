import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { modalHeader, titleStyle } from '@/components/classes';
import { useT } from '@/lib/i18n';

type Props = {
  title: ReactNode;
  onClose: () => void;
};

export function ModalHeader({ title, onClose }: Props) {
  const t = useT();
  const close = t('common.actions.close');

  return (
    <div className={modalHeader}>
      <span className={cn(titleStyle, 'min-w-0 wrap-anywhere')}>{title}</span>

      <IconButton variant="ghost" size="sm" label={close} onClick={onClose}>
        <XIcon />
      </IconButton>
    </div>
  );
}
