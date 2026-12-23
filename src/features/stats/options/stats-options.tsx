import { Segmented } from '@mue/ui/segmented';
import { cn } from 'cn';
import { CircleAlertIcon, DownloadIcon, LockIcon, RotateCcwIcon, TrophyIcon } from 'lucide-react';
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
import { useLanguage, useT } from '@/lib/i18n';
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
  const language = useLanguage();
  const data = achievementText(id);

  return (
    <li className="flex min-h-15 items-center gap-3.5 px-4 py-2.5">
      {achieved ? (
        <TrophyIcon aria-hidden className="shrink-0 text-[18px] text-brand-ink" />
      ) : (
        <LockIcon aria-hidden className="shrink-0 text-[18px] text-muted-foreground" />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('text-[14px] font-medium', !achieved && 'text-muted-foreground')}>
          {data.name}
        </span>

        {achieved && <span className="text-[13px] text-muted-foreground">{data.description}</span>}
      </div>

      {achieved && timestamp && (
        <span className="text-[13px] text-muted-foreground">
          {new Date(timestamp).toLocaleDateString(language, { dateStyle: 'medium' })}
        </span>
      )}
    </li>
  );
}

export function Stats() {
  const t = useT();
  const stats = useStore(statsStore, (state) => state.data);

  const progress = { ...initialProgress(), ...useStore(statsStore, (state) => state.progress) };

  const preview = useStore(uiStore, (state) => state.welcome === 'preview');

  const [view, setView] = useState<'unlocked' | 'locked'>('unlocked');
  const [clearing, setClearing] = useState(false);

  const achievements = checkAchievements(stats);
  const unlocked = achievements.filter((achievement) => achievement.achieved);
  const locked = achievements.filter((achievement) => !achievement.achieved);

  const shown = view === 'unlocked' ? unlocked : locked;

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

      <Dashboard progress={progress} />

      <Group
        title={t('stats.settings.achievements')}
        action={
          <Segmented
            label={t('stats.settings.achievements')}
            value={view}
            onChange={setView}
            options={[
              { value: 'unlocked', label: `${t('stats.settings.achieved')} (${unlocked.length})` },
              { value: 'locked', label: `${t('stats.settings.locked')} (${locked.length})` },
            ]}
          />
        }
      >
        {shown.length > 0 ? (
          <ul className="m-0 list-none divide-y divide-border p-0">
            {shown.map((achievement) => (
              <Achievement key={achievement.id} {...achievement} />
            ))}
          </ul>
        ) : (
          <div className="px-4 py-8 text-center text-[14px] text-muted-foreground">
            {t(
              view === 'unlocked' ? 'stats.settings.none_unlocked' : 'stats.settings.all_unlocked',
            )}
          </div>
        )}
      </Group>

      <Sessions refresh={progress.totalXp} />
    </>
  );
}
