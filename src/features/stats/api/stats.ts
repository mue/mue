import { toast } from 'react-toastify';
import { t } from '@/lib/i18n';
import { getSetting, setSetting, type StatsData } from '@/lib/settings';
import { achievementText, newAchievements } from '@/features/stats/api/achievements';
import { logEvent } from '@/features/stats/api/event-log';
import {
  addXp,
  initialProgress,
  updateStreak,
  xpForEvent,
  type StatsProgress,
} from '@/features/stats/api/progress';

const tabId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
const quiet = { icon: false, closeButton: false } as const;

export const currentTabId = () => tabId;

export const getProgress = (): StatsProgress => ({
  ...initialProgress(),
  ...getSetting('statsProgress'),
});

function announceAchievements(stats: StatsData) {
  if (getSetting('showWelcome')) return;
  for (const achievement of newAchievements(stats)) {
    const { name } = achievementText(achievement.id);
    toast.info(`🏆 ${t('stats.settings.achievement_unlocked', { name })}`, quiet);
  }
}

function record(type: string, name: string, stats: StatsData) {
  setSetting('statsData', stats);
  announceAchievements(stats);

  const now = new Date();
  const streaked = updateStreak(getProgress(), now);
  const xp = xpForEvent(type, name, streaked.streak.current);
  const { progress, levelled } = addXp(streaked, xp);
  setSetting('statsProgress', progress);
  if (levelled && !getSetting('showWelcome')) {
    toast.info(`🎉 ${t('stats.settings.level_up', { level: progress.level })}`, quiet);
  }

  logEvent({ type, name, timestamp: now.getTime(), xp, tabId }).catch((error) =>
    console.error('Failed to log stats event', error),
  );
}

export function postEvent(type: string, name: string) {
  const value = name.toLowerCase().replaceAll(' ', '-');
  const stats = getSetting('statsData');
  const events = typeof stats[type] === 'object' ? stats[type] : {};
  record(type, value, { ...stats, [type]: { ...events, [value]: (events[value] ?? 0) + 1 } });
}

export function tabLoad() {
  const stats = getSetting('statsData');
  record('tab-load', 'new-tab', { ...stats, 'tabs-opened': (stats['tabs-opened'] ?? 0) + 1 });
}
