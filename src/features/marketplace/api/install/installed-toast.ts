import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';

const ACTION_DURATION = 8000;

export function installedToast(show: (() => void) | undefined) {
  if (show) {
    toast(t('toasts.installed_next_tab'), {
      duration: ACTION_DURATION,
      action: { label: t('toasts.show_now'), onClick: show },
    });
  } else {
    toast(t('toasts.installed'));
  }
}
