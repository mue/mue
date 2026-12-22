import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import Modal from 'react-modal';
import { FaTrophy } from 'react-icons/fa';
import {
  MdAccessTime,
  MdDownload,
  MdError,
  MdLock,
  MdRestartAlt,
  MdShowChart,
} from 'react-icons/md';
import { toast } from 'react-toastify';
import { Button as LegacyButton } from 'components/Elements';
import { Header } from 'components/Layout/Settings';
import { useT } from 'contexts';
import {
  checkAchievements,
  getLocalisedAchievementData,
  type CheckedAchievement,
} from 'features/stats/api/achievements';
import { setSetting, useRawSetting, useSetting, type StatsData } from 'lib/settings';
import { formatNumber } from 'utils/formatNumber';
import { saveFile } from 'utils/saveFile';
import { ClearModal } from './ClearModal';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}>;

const section = 'modals.main.settings.sections.stats';
const subtitle = 'font-[family-name:Inter,sans-serif]! text-glass-muted';
const badge = 'rounded-full p-[15px] text-[20px]! shadow-[0_0_0_1px_var(--glass-ring)]';

const count = (stats: StatsData, type: string, name: string) => {
  const events = stats[type];
  return typeof events === 'object' ? (events[name] ?? 0) : 0;
};

const pad = (value: number) => value.toString().padStart(2, '0');

function Achievement({ id, achieved, timestamp }: CheckedAchievement) {
  const [data, setData] = useState({ name: '', description: '' });

  useEffect(() => {
    getLocalisedAchievementData(id).then(setData);
  }, [id]);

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
  const stats = useSetting('statsData');
  const preview = useRawSetting('welcomePreview') === 'true';
  const [clearing, setClearing] = useState(false);
  const achievements = checkAchievements(stats);
  const unlocked = achievements.filter((achievement) => achievement.achieved);
  const locked = achievements.filter((achievement) => !achievement.achieved);

  const reset = () => {
    setSetting('statsData', {});
    setSetting('achievements', []);
    setSetting('achievementTimestamps', {});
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
        <Header title={t(`${section}.title`)} report={false} />
        <div className="emptyItems">
          <div className="emptyMessage">
            <div className="loaderHolder">
              <MdError />
              <span className="title">
                {t('modals.main.settings.sections.advanced.preview_data_disabled.title')}
              </span>
              <span className="subtitle">
                {t('modals.main.settings.sections.advanced.preview_data_disabled.description')}
              </span>
            </div>
          </div>
        </div>
      </>
    );
  }

  const figures = [
    ['tabs_opened', stats['tabs-opened'] ?? 0],
    ['backgrounds_favourited', count(stats, 'feature', 'background-favourite')],
    ['backgrounds_downloaded', count(stats, 'feature', 'background-download')],
    ['quotes_favourited', count(stats, 'feature', 'quote-favourite')],
    ['quicklinks_added', count(stats, 'feature', 'quicklink-add')],
    ['settings_changed', typeof stats.setting === 'object' ? Object.keys(stats.setting).length : 0],
    ['addons_installed', count(stats, 'marketplace', 'install')],
  ] as const;

  return (
    <>
      <Header title={t(`${section}.title`)} report={false}>
        <Button
          type="settings"
          onClick={download}
          icon={<MdDownload />}
          label={t('widgets.background.download')}
        />
        <Button
          type="settings"
          onClick={() => setClearing(true)}
          icon={<MdRestartAlt />}
          label={t('modals.main.settings.buttons.reset')}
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
        <div className="rounded-[12px] bg-modal-secondary p-[25px] shadow-[0_0_0_1px_var(--modal-active)]">
          <div className="mb-[30px] flex justify-center">
            <MdShowChart className="text-[50px] text-glass-muted" />
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2.5">
            {figures.map(([key, value]) => (
              <div key={key} className="flex flex-col text-[20px]">
                <span className={`${subtitle} capitalize`}>{t(`${section}.sections.${key}`)}</span>
                <span>{formatNumber(value)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <span className="text-[24px] font-semibold">{t(`${section}.achievements`)}</span>
          <br />
          <span className={subtitle}>
            {t(`${section}.unlocked`, { count: `${unlocked.length}/${achievements.length}` })}
          </span>
        </div>
        <div className="flex flex-col gap-[15px]">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-2.5">
            {unlocked.map((achievement) => (
              <Achievement key={achievement.id} {...achievement} />
            ))}
          </div>
          <span className="text-[24px] font-semibold">{t(`${section}.locked`)}</span>
          <div className="preferencesInactive grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-2.5">
            {locked.map((achievement) => (
              <Achievement key={achievement.id} {...achievement} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default Stats;
