import { createElement } from 'react';

import { getAppState } from '@/lib/app-state';
import { t } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { achievementText, newAchievements } from '@/features/stats/api/achievements';
import { type EventDetail, logEvent } from '@/features/stats/api/history';
import { type StatsData, statsStore } from '@/features/stats/api/store';
import { AchievementLink } from '@/features/stats/components/achievement-link';

const ANNOUNCED_FOR = 6000;
const LET_OTHERS_GO_FIRST = 1000;

function whenNothingElseIsSaid(announce: () => void) {
  setTimeout(() => {
    if (toast.getToasts().length > 0) {
      whenNothingElseIsSaid(announce);
    } else {
      announce();
    }
  }, LET_OTHERS_GO_FIRST);
}

function announceAchievements(stats: StatsData) {
  if (getAppState().showWelcome) {
    return;
  }

  for (const { id } of newAchievements(stats)) {
    const { name } = achievementText(id);
    const text = `🏆 ${t('toasts.achievement_unlocked', { name })}`;

    whenNothingElseIsSaid(() => {
      toast.info(createElement(AchievementLink, { id, text }), {
        id: `achievement-${id}`,
        duration: ANNOUNCED_FOR,
        icon: null,
        closeButton: false,
      });
    });
  }
}

function record(type: string, name: string, stats: StatsData, detail?: EventDetail) {
  if (!getSetting('stats.recording')) {
    return;
  }

  statsStore.setState({ data: stats });
  announceAchievements(stats);

  logEvent({ type, name, timestamp: Date.now(), ...(detail && { detail }) }).catch((error) =>
    console.error('Failed to log stats event', error),
  );
}

export function postEvent(type: string, name: string, detail?: EventDetail) {
  const value = name.toLowerCase().replaceAll(' ', '-');
  const stats = statsStore.getState().data;
  const events = typeof stats[type] === 'object' ? stats[type] : {};

  const counted = { ...events, [value]: (events[value] ?? 0) + 1 };

  record(type, value, { ...stats, [type]: counted }, detail);
}

export function tabLoad() {
  const stats = statsStore.getState().data;

  record('tab-load', 'new-tab', { ...stats, 'tabs-opened': (stats['tabs-opened'] ?? 0) + 1 });
}
