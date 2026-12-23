import {
  ChevronDownIcon,
  ChevronUpIcon,
  CircleAlertIcon,
  DownloadIcon,
  LockIcon,
  RotateCcwIcon,
  TrophyIcon,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { ConfirmModal } from '@/components/modals/confirm-modal';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { uiStore } from '@/lib/ui';
import { saveFile } from '@/utils/save-file';

import {
  checkAchievements,
  achievementText,
  type CheckedAchievement,
} from '@/features/stats/api/achievements';
import { clearEventLog } from '@/features/stats/api/history';
import { initialProgress } from '@/features/stats/api/progress';
import { statsStore } from '@/features/stats/api/store';
import { Dashboard } from '@/features/stats/options/dashboard';
import { Overview } from '@/features/stats/options/overview';
import { Sessions } from '@/features/stats/options/sessions';

const pad = (value: number) => value.toString().padStart(2, '0');

function Achievement({ id, achieved, timestamp }: CheckedAchievement) {
  useT();
  const data = achievementText(id);

  return (
    <div className="flex items-center gap-3 rounded-[12px] bg-card p-3.5 ring-1 ring-border">
      {achieved ? (
        <TrophyIcon className="shrink-0 text-[20px] text-brand-ink" />
      ) : (
        <LockIcon className="shrink-0 text-[20px] text-muted-foreground" />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[14px] font-medium">{data.name}</span>

        <span className="text-[13px] text-muted-foreground">
          {achieved ? data.description : '?????'}
        </span>
      </div>

      {achieved && timestamp && (
        <span className="self-start text-[12px] text-muted-foreground">
          {new Date(timestamp).toLocaleDateString()}
        </span>
      )}
    </div>
  );
}

export function Stats() {
  const t = useT();
  const stats = useStore(statsStore, (state) => state.data);

  const progress = { ...initialProgress(), ...useStore(statsStore, (state) => state.progress) };

  const preview = useStore(uiStore, (state) => state.welcome === 'preview');

  const [showLocked, setShowLocked] = useState(false);
  const [clearing, setClearing] = useState(false);

  const achievements = checkAchievements(stats);
  const unlocked = achievements.filter((achievement) => achievement.achieved);
  const locked = achievements.filter((achievement) => !achievement.achieved);

  const reset = () => {
    statsStore.setState({
      data: {},
      achievements: [],
      achievementTimestamps: {},
      progress: initialProgress(),
    });

    clearEventLog().catch((error) => console.error('Failed to clear the stats log', error));
    setClearing(false);
    toast(t('toasts.stats_reset'));
  };

  const download = () => {
    const date = new Date();
    const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

    saveFile(JSON.stringify({ ...stats, progress }, null, 2), `mue_stats_${stamp}.json`);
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
          title={t('settings.advanced.reset.title')}
          question={t('stats.settings.clear.question')}
          description={t('stats.settings.clear.information')}
          icon={<RotateCcwIcon />}
          label={t('common.actions.reset')}
          onConfirm={reset}
          modalClose={() => setClearing(false)}
        />
      </Modal>

      <Overview progress={progress} />

      <section className="flex flex-col gap-2.5">
        <Group
          title={t('stats.settings.achievements')}
          description={t('stats.settings.unlocked', {
            count: `${unlocked.length}/${achievements.length}`,
          })}
          action={
            <Button
              onClick={() => setShowLocked(!showLocked)}
              icon={showLocked ? <ChevronUpIcon /> : <ChevronDownIcon />}
              iconPlacement="right"
              label={t('stats.settings.locked')}
            />
          }
        />

        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2.5">
          {(showLocked ? [...unlocked, ...locked] : unlocked).map((achievement) => (
            <Achievement key={achievement.id} {...achievement} />
          ))}
        </div>
      </section>

      <Dashboard progress={progress} />
      <Sessions refresh={progress.totalXp} />
    </>
  );
}
