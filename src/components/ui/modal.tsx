import { DialogFrame, DialogTitle } from '@mue/ui/dialog';
import { cn } from 'cn';
import { useEffect, type ReactNode } from 'react';

import { countDialog } from '@/lib/ui';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  className?: string;
  overlayClassName?: string;
  dismissible?: boolean;
  children: ReactNode;
};

export function Modal({ open, title, className, children, ...props }: Props) {
  useEffect(() => (open ? countDialog() : undefined), [open]);

  return (
    <DialogFrame
      open={open}
      aria-describedby={undefined}
      className={cn('overflow-hidden select-none', className)}
      {...props}
    >
      <DialogTitle className="sr-only">{title}</DialogTitle>
      {children}
    </DialogFrame>
  );
}
