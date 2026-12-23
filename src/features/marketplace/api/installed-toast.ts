import { toast } from 'sonner';

import { t } from '@/lib/i18n';

export function installedToast(show: (() => void) | undefined) {
  if (show) {
    toast(t('toasts.installed_next_tab'), {
      action: { label: t('toasts.show_now'), onClick: show },
    });
  } else {
    toast(t('toasts.installed'));
  }
}
