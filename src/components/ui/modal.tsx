import { DialogFrame, DialogTitle } from '@mue/ui/dialog';
import { cn } from 'cn';
import { createContext, useEffect, useState, type ComponentProps, type ReactNode } from 'react';

import { countDialog } from '@/lib/ui';

export const TitledContext = createContext<((titled: boolean) => void) | null>(null);

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  className?: string;
  overlayClassName?: string;
  dismissible?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof DialogFrame>['onCloseAutoFocus'];
  children: ReactNode;
};

export function Modal({ open, title, className, children, ...props }: Props) {
  const [titled, setTitled] = useState(false);

  useEffect(() => (open ? countDialog() : undefined), [open]);

  return (
    <DialogFrame
      open={open}
      aria-describedby={undefined}
      className={cn('overflow-hidden select-none', className)}
      {...props}
    >
      {!titled && <DialogTitle className="sr-only">{title}</DialogTitle>}
      <TitledContext value={setTitled}>{children}</TitledContext>
    </DialogFrame>
  );
}
