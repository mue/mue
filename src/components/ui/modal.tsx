import { cn } from 'cn';
import { Dialog } from 'radix-ui';
import { useEffect, useRef, type ReactNode } from 'react';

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

const motion =
  'duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0';

export function Modal({
  open,
  onClose,
  title,
  className,
  overlayClassName,
  dismissible = true,
  children,
}: Props) {
  const opener = useRef<Element | null>(null);

  useEffect(() => (open ? countDialog() : undefined), [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-100 grid place-items-center bg-black/50',
            motion,
            overlayClassName,
          )}
        >
          <Dialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              opener.current = document.activeElement;
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();

              if (opener.current instanceof HTMLElement) {
                opener.current.focus();
              }
            }}
            onInteractOutside={(event) => !dismissible && event.preventDefault()}
            className={cn(
              'overflow-hidden rounded-[12px] text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] ring-1 ring-border outline-none select-none data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
              motion,
              className,
            )}
          >
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
