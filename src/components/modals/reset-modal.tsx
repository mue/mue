import { RotateCcwIcon } from 'lucide-react';

import { ConfirmModal } from '@/components/modals/confirm-modal';
import { setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';
import { browserLanguage } from '@/lib/settings/init';
import { flushStorage, resetStorage } from '@/lib/storage/persisted';

import { forgetAnswers } from '@/features/custom/api/answers';
import { postEvent } from '@/features/stats/api/stats';

export function ResetModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();

  const reset = async () => {
    postEvent('setting', 'Reset');
    resetStorage();
    setSetting('app.language', browserLanguage());
    setAppState({ showWelcome: false, defaultPacksPending: true });
    await forgetAnswers();
    await flushStorage();
    window.location.reload();
  };

  return (
    <ConfirmModal
      title={t('settings.advanced.reset.title')}
      question={t('settings.advanced.reset.question')}
      description={t('settings.advanced.reset.information')}
      icon={<RotateCcwIcon />}
      label={t('common.actions.reset')}
      onConfirm={reset}
      modalClose={modalClose}
    />
  );
}
