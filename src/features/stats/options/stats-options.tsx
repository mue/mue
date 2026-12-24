import { CircleAlertIcon, DownloadIcon, RotateCcwIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { ConfirmModal } from '@/components/modals/confirm-modal';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { uiStore } from '@/lib/ui';
import { saveFile } from '@/utils/save-file';

import { clearEventLog } from '@/features/stats/api/history';
import { statsStore } from '@/features/stats/api/store';
import { Achievements } from '@/features/stats/options/achievements';
import { Activity } from '@/features/stats/options/activity';

const pad = (value: number) => value.toString().padStart(2, '0');

export function Stats() {
  const t = useT();
  const stats = useStore(statsStore, (state) => state.data);

  const preview = useStore(uiStore, (state) => state.welcome === 'preview');

  const [clearing, setClearing] = useState(false);

  const reset = () => {
    statsStore.setState({
      data: {},
      achievements: [],
      achievementTimestamps: {},
    });

    clearEventLog().catch((error) => console.error('Failed to clear the stats log', error));
    setClearing(false);
    toast(t('toasts.stats_reset'));
  };

  const download = () => {
    const date = new Date();
    const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

    saveFile(JSON.stringify(stats, null, 2), `mue_stats_${stamp}.json`);
  };

  if (preview) {
    return (
      <>
        <Header title={t('stats.settings.title')} />

        <EmptyState
          className={emptyItems}
          icon={<CircleAlertIcon />}
          title={t('settings.advanced.preview_data_disabled.title')}
          description={t('settings.advanced.preview_data_disabled.description')}
        />
      </>
    );
  }

  return (
    <>
      <Header title={t('stats.settings.title')}>
        <Button
          type="settings"
          onClick={download}
          icon={<DownloadIcon />}
          label={t('background.widget.download')}
        />

        <Button
          type="settings"
          onClick={() => setClearing(true)}
          icon={<RotateCcwIcon />}
          label={t('common.actions.reset')}
        />
      </Header>

      <Modal open={clearing} onClose={() => setClearing(false)} title={t('stats.settings.title')}>
        <ConfirmModal
          title={t('stats.settings.clear.question')}
          description={t('stats.settings.clear.information')}
          icon={<RotateCcwIcon />}
          label={t('common.actions.reset')}
          onConfirm={reset}
          modalClose={() => setClearing(false)}
        />
      </Modal>

      <Activity />
      <Achievements />

      <Group>
        <SwitchRow
          name="stats.recording"
          title={t('stats.settings.recording.title')}
          description={t('stats.settings.recording.description')}
        />
      </Group>
    </>
  );
}
