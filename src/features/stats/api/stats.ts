import { toast } from 'react-toastify';
import variables from 'config/variables';
import { getSetting, setSetting, type StatsData } from 'lib/settings';
import { getLocalisedAchievementData, newAchievements } from './achievements';

async function announceAchievements(stats: StatsData) {
  if (getSetting('showWelcome')) return;
  for (const achievement of newAchievements(stats)) {
    const { name } = await getLocalisedAchievementData(achievement.id);
    toast.info(
      `🏆 ${variables.getMessage('modals.main.settings.sections.stats.achievement_unlocked', { name })}`,
      { icon: false, closeButton: false },
    );
  }
}

function save(stats: StatsData) {
  setSetting('statsData', stats);
  void announceAchievements(stats);
}

export function postEvent(type: string, name: string) {
  const value = name.toLowerCase().replaceAll(' ', '-');
  const stats = getSetting('statsData');
  const events = typeof stats[type] === 'object' ? stats[type] : {};
  save({ ...stats, [type]: { ...events, [value]: (events[value] ?? 0) + 1 } });
}

export function tabLoad() {
  const stats = getSetting('statsData');
  save({ ...stats, 'tabs-opened': (stats['tabs-opened'] ?? 0) + 1 });
}

export default { postEvent, tabLoad };
