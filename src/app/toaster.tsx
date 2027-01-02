import { buttonStyles, iconButtonStyles } from '@mue/ui/button';
import { cn } from 'cn';
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { useEffect } from 'react';
import { toast, Toaster as Sonner } from 'sonner';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { toasterReady } from '@/lib/toast';

const icons = {
  success: <CircleCheckIcon className="text-success" />,
  info: <InfoIcon className="text-muted-foreground" />,
  warning: <TriangleAlertIcon className="text-brand-ink" />,
  error: <CircleAlertIcon className="text-destructive" />,
  close: <XIcon />,
};

export function Toaster() {
  const t = useT();
  const duration = useSetting('app.toastDuration');

  useEffect(() => toasterReady(toast), []);

  return (
    <Sonner
      position="bottom-center"
      offset={16}
      mobileOffset={{ bottom: 68, left: 16, right: 16 }}
      gap={8}
      closeButton
      icons={icons}
      containerAriaLabel={t('toasts.region')}
      className="min-[601px]:max-[1120px]:has-[.pinned-toast]:bottom-[76px]!"
      toastOptions={{
        duration,
        unstyled: true,
        closeButtonAriaLabel: t('common.actions.close'),
        classNames: {
          toast:
            'box-border flex min-h-12 w-full max-sm:w-fit! max-sm:min-w-[200px] max-sm:mx-auto items-center gap-3 rounded-(--radius-panel) bg-popover py-2 ps-4 pe-2 text-[14px] text-popover-foreground shadow-(--shadow-dialog) ring-1 ring-border',
          content: 'min-w-0 flex-1 py-1 leading-5 wrap-anywhere',
          description: 'text-[13px] text-muted-foreground',
          icon: 'flex shrink-0 text-[18px]',
          actionButton: cn(buttonStyles({ size: 'sm' }), 'font-semibold'),
          cancelButton: buttonStyles({ variant: 'ghost', size: 'sm' }),
          closeButton: cn(iconButtonStyles({ variant: 'ghost', size: 'sm' }), 'order-last'),
        },
      }}
    />
  );
}
