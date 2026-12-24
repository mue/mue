import { IconButton } from '@mue/ui/button';
import { DialogTitle } from '@mue/ui/dialog';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { use, useLayoutEffect, type ReactNode } from 'react';

import { modalHeader, titleStyle } from '@/components/classes';
import { TitledContext } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';

type Props = {
  title: ReactNode;
  onClose: () => void;
};

export function ModalHeader({ title, onClose }: Props) {
  const t = useT();
  const setTitled = use(TitledContext);
  const close = t('common.actions.close');

  useLayoutEffect(() => {
    setTitled?.(true);
    return () => setTitled?.(false);
  }, [setTitled]);

  return (
    <div className={modalHeader}>
      <DialogTitle className={cn(titleStyle, 'm-0! min-w-0 text-[18px]! wrap-anywhere')}>
        {title}
      </DialogTitle>

      <IconButton variant="ghost" size="sm" label={close} onClick={onClose}>
        <XIcon />
      </IconButton>
    </div>
  );
}
