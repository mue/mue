import { CheckIcon, DownloadIcon, MinusIcon, RotateCcwIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { browserLanguage } from '@/lib/settings/init';
import { forgetLegacy } from '@/lib/settings/legacy';
import { flushStorage, resetStorage } from '@/lib/storage/persisted';

import { forgetAnswers } from '@/features/custom/api/answers';
import { exportSettings } from '@/features/settings/api/export';
import { clearEventLog } from '@/features/stats/api/history';

const LOST = ['settings', 'widgets', 'packs', 'stats'] as const;

function List({ title, icon, items }: { title: string; icon: ReactNode; items: string[] }) {
  return (
    <div>
      <h3 className="m-0 mb-2 text-[13px] font-medium text-muted-foreground">{title}</h3>

      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[14px]">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 [&_svg]:mt-[3px] [&_svg]:shrink-0">
            {icon}
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ResetModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();
  const syncing = useSetting('app.sync');

  const [saved, setSaved] = useState(false);
  const [resetting, setResetting] = useState(false);

  const reset = async () => {
    setResetting(true);
    resetStorage();
    setSetting('app.language', browserLanguage());
    setAppState({ showWelcome: false, defaultPacksPending: true });
    await forgetAnswers();

    await clearEventLog().catch((error) => console.error('Failed to clear the stats log', error));
    await flushStorage();
    forgetLegacy();
    window.location.reload();
  };

  const kept = [
    t('settings.advanced.reset.kept.uploads'),
    ...(syncing ? [t('settings.advanced.reset.kept.sync')] : []),
  ];

  return (
    <div className="box-border flex w-[440px] max-w-[92vw] flex-col gap-5 bg-background p-5">
      <ModalHeader title={t('settings.advanced.reset.title')} onClose={modalClose} />

      <List
        title={t('settings.advanced.reset.lost.title')}
        icon={<MinusIcon className="text-destructive" />}
        items={LOST.map((item) => t(`settings.advanced.reset.lost.${item}`))}
      />

      <List
        title={t('settings.advanced.reset.kept.title')}
        icon={<CheckIcon className="text-success" />}
        items={kept}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius-panel) bg-muted py-3 ps-4 pe-3">
        <span role="status" className="min-w-0 flex-1 basis-40 text-[14px]">
          {t(saved ? 'settings.advanced.reset.saved' : 'settings.advanced.reset.save_first')}
        </span>

        <Button
          icon={saved ? <CheckIcon /> : <DownloadIcon />}
          label={t('settings.advanced.reset.save')}
          onClick={() => {
            exportSettings();
            setSaved(true);
          }}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={modalClose} label={t('common.actions.cancel')} />

        <Button
          type="destructive"
          onClick={reset}
          disabled={resetting}
          icon={<RotateCcwIcon />}
          label={t('settings.advanced.data.reset.title')}
        />
      </div>
    </div>
  );
}
