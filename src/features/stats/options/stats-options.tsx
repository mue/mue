import { useState } from 'react';
import Modal from 'react-modal';
import { FaTrophy } from 'react-icons/fa';
import {
  MdAccessTime,
  MdDownload,
  MdError,
  MdExpandLess,
  MdExpandMore,
  MdLock,
  MdRestartAlt,
} from 'react-icons/md';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/settings/header';
import { useT } from '@/lib/i18n';
import {
  checkAchievements,
  achievementText,
  type CheckedAchievement,
} from '@/features/stats/api/achievements';
import { clearEventLog } from '@/features/stats/api/event-log';
import { initialProgress } from '@/features/stats/api/progress';
import { useStore } from 'zustand';
import { statsStore } from '@/features/stats/api/store';
import { uiStore } from '@/lib/ui';
import { saveFile } from '@/utils/save-file';
import { ClearModal } from '@/features/stats/options/clear-modal';
import { Dashboard } from '@/features/stats/options/dashboard';
import { Overview } from '@/features/stats/options/overview';
import { Sessions } from '@/features/stats/options/sessions';
import { emptyItems, emptyMessage, subtitleStyle, titleStyle } from '@/components/classes';
import { cn } from 'cn';

const subtitle = 'text-glass-muted';
const badge = 'rounded-full p-[15px] text-[20px]! shadow-[0_0_0_1px_var(--glass-ring)]';

const pad = (value: number) => value.toString().padStart(2, '0');

function Achievement({ id, achieved, timestamp }: CheckedAchievement) {
  useT();
  const data = achievementText(id);

  return (
    <div className="flex flex-row! items-center gap-2.5 rounded-[12px] border border-solid border-modal-active bg-modal-secondary px-2.5 py-5">
      {achieved ? (
        <FaTrophy
          className={`${badge} bg-[linear-gradient(#fff,#ddd)] dark:bg-[linear-gradient(#0e1013,#322a2a)]`}
        />
      ) : (
        <MdLock className={badge} />
      )}
      <div className="flex flex-col gap-0.5">
        {achieved && timestamp && (
          <span className="flex flex-row items-center gap-[5px] text-[12px] text-glass-muted">
            <MdAccessTime /> {new Date(timestamp).toLocaleDateString()}
          </span>
        )}
        <span className="text-[18px] font-bold">{data.name}</span>
        <span className={`${subtitle} text-[13px]!`}>{achieved ? data.description : '?????'}</span>
      </div>
    </div>
  );
}

export function Stats() {
  const t = useT();
  const stats = useStore(statsStore, (state) => state.data);
  const progress = { ...initialProgress(), ...useStore(statsStore, (state) => state.progress) };
  const [showLocked, setShowLocked] = useState(false);
  const preview = useStore(uiStore, (state) => state.welcome === 'preview');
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
        <Header title={t('stats.settings.title')} report={false} />
        <div className={emptyItems}>
          <div className={emptyMessage}>
            <div className="flex flex-col items-center gap-[15px]">
              <MdError />
              <span className={cn(titleStyle, 'm-[10px]')}>
                {t('settings.advanced.preview_data_disabled.title')}
              </span>
              <span className={subtitleStyle}>
                {t('settings.advanced.preview_data_disabled.description')}
              </span>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header title={t('stats.settings.title')} report={false}>
        <Button
          type="settings"
          onClick={download}
          icon={<MdDownload />}
          label={t('background.widget.download')}
        />
        <Button
          type="settings"
          onClick={() => setClearing(true)}
          icon={<MdRestartAlt />}
          label={t('common.actions.reset')}
        />
      </Header>
      <Modal
        closeTimeoutMS={100}
        onRequestClose={() => setClearing(false)}
        isOpen={clearing}
        className="Modal ClearModal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <ClearModal modalClose={() => setClearing(false)} resetStats={reset} />
      </Modal>
      <div className="modalInfoPage flex w-full flex-col gap-[30px]">
        <Overview progress={progress} />
        <div>
          <span className="text-[24px] font-semibold">{t('stats.settings.achievements')}</span>
          <br />
          <span className={subtitle}>
            {t('stats.settings.unlocked', {
              count: `${unlocked.length}/${achievements.length}`,
            })}
          </span>
        </div>
        <div className="flex flex-col gap-[15px]">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-2.5">
            {unlocked.map((achievement) => (
              <Achievement key={achievement.id} {...achievement} />
            ))}
          </div>
          <button
            type="button"
            aria-expanded={showLocked}
            onClick={() => setShowLocked(!showLocked)}
            className="flex cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-left text-inherit [font:inherit]"
          >
            <span className="text-[24px] font-semibold">{t('stats.settings.locked')}</span>
            {showLocked ? (
              <MdExpandLess className="text-[24px]" />
            ) : (
              <MdExpandMore className="text-[24px]" />
            )}
          </button>
          {showLocked && (
            <div className="pointer-events-none grid opacity-50 transition duration-400 ease-in-out grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-2.5">
              {locked.map((achievement) => (
                <Achievement key={achievement.id} {...achievement} />
              ))}
            </div>
          )}
        </div>
        <Dashboard progress={progress} />
        <Sessions refresh={progress.totalXp} />
      </div>
    </>
  );
}

export default Stats;
