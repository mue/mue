import { CheckIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { startAgain } from '@/lib/settings/init';
import { forgetLegacy } from '@/lib/settings/legacy';
import { flushStorage } from '@/lib/storage/persisted';

import { forgetAnswers } from '@/features/custom/api/answers';
import { exportSettings } from '@/features/settings/api/export';
import { clearEventLog } from '@/features/stats/api/history';

export function ResetModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();
  const syncing = useSetting('app.sync');

  const [saved, setSaved] = useState(false);
  const [resetting, setResetting] = useState(false);

  const reset = async () => {
    setResetting(true);
    startAgain();
    setAppState({ showWelcome: false });
    await forgetAnswers();

    await clearEventLog().catch((error) => console.error('Failed to clear the stats log', error));
    await flushStorage();
    forgetLegacy();
    window.location.reload();
  };

  return (
    <div className="box-border flex w-[460px] max-w-[92vw] flex-col gap-5 bg-background p-6">
      <ModalHeader title={t('settings.advanced.reset.title')} onClose={modalClose} />

      <p className="m-0 text-[15px] leading-normal text-pretty text-muted-foreground">
        {t(`settings.advanced.reset.${syncing ? 'message_synced' : 'message'}`)}
      </p>

      <div className="flex">
        <Button
          icon={saved ? <CheckIcon /> : <DownloadIcon />}
          label={t(`app.critical_error.${saved ? 'saved' : 'save'}`)}
          onClick={() => {
            void exportSettings();
            setSaved(true);
          }}
        />
      </div>

      <div className="flex justify-end gap-2 border-0 border-t border-solid border-border pt-5">
        <Button onClick={modalClose} label={t('common.actions.cancel')} />

        <Button
          type="destructive"
          onClick={reset}
          disabled={resetting}
          label={t('common.actions.reset')}
        />
      </div>
    </div>
  );
}
