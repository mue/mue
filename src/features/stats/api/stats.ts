import { toast } from 'sonner';

import { getAppState } from '@/lib/app-state';
import { t } from '@/lib/i18n';

import { achievementText, newAchievements } from '@/features/stats/api/achievements';
import { logEvent } from '@/features/stats/api/history';
import {
  addXp,
  initialProgress,
  updateStreak,
  xpForEvent,
  type StatsProgress,
} from '@/features/stats/api/progress';
import { statsStore, type StatsData } from '@/features/stats/api/store';

const tabId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
const quiet = { icon: false, closeButton: false } as const;

export const currentTabId = () => tabId;

export const getProgress = (): StatsProgress => {
  return {
    ...initialProgress(),
    ...statsStore.getState().progress,
  };
};

function announceAchievements(stats: StatsData) {
  if (getAppState().showWelcome) {
    return;
  }

  for (const achievement of newAchievements(stats)) {
    const { name } = achievementText(achievement.id);

    toast.info(`🏆 ${t('toasts.achievement_unlocked', { name })}`, quiet);
  }
}

function record(type: string, name: string, stats: StatsData) {
  statsStore.setState({ data: stats });
  announceAchievements(stats);

  const now = new Date();
  const streaked = updateStreak(getProgress(), now);
  const xp = xpForEvent(type, name, streaked.streak.current);
  const { progress, levelled } = addXp(streaked, xp);

  statsStore.setState({ progress });

  if (levelled && !getAppState().showWelcome) {
    toast.info(`🎉 ${t('toasts.level_up', { level: progress.level })}`, quiet);
  }

  logEvent({ type, name, timestamp: now.getTime(), xp, tabId }).catch((error) =>
    console.error('Failed to log stats event', error),
  );
}

export function postEvent(type: string, name: string) {
  const value = name.toLowerCase().replaceAll(' ', '-');
  const stats = statsStore.getState().data;
  const events = typeof stats[type] === 'object' ? stats[type] : {};

  record(type, value, { ...stats, [type]: { ...events, [value]: (events[value] ?? 0) + 1 } });
}

export function tabLoad() {
  const stats = statsStore.getState().data;

  record('tab-load', 'new-tab', { ...stats, 'tabs-opened': (stats['tabs-opened'] ?? 0) + 1 });
}
