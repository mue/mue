import { t, type TranslationKey } from '@/lib/i18n';

import data from '@/features/stats/achievements.json';
import { statsStore, type StatsData } from '@/features/stats/api/store';

type Achievement = { id: string; condition: { type: string; amount: number } };
export type CheckedAchievement = Achievement & {
  achieved: boolean;
  count: number;
  timestamp?: number;
};

const achievements = data as Achievement[];

function countFor({ condition }: Achievement, stats: StatsData) {
  if (condition.type === 'tabsOpened') {
    return stats['tabs-opened'] ?? 0;
  }

  if (condition.type === 'addonInstall' && typeof stats.marketplace === 'object') {
    return stats.marketplace.install ?? 0;
  }

  return 0;
}

export function checkAchievements(stats: StatsData): CheckedAchievement[] {
  const { achievements: unlocked, achievementTimestamps: timestamps } = statsStore.getState();

  return achievements.map((achievement) => {
    const count = countFor(achievement, stats);

    return {
      ...achievement,
      achieved: unlocked.includes(achievement.id) || count >= achievement.condition.amount,
      count,
      timestamp: timestamps[achievement.id],
    };
  });
}

export function newAchievements(stats: StatsData) {
  const { achievements: unlocked, achievementTimestamps } = statsStore.getState();
  const now = Date.now();
  const fresh = checkAchievements(stats)
    .filter((achievement) => achievement.achieved && !unlocked.includes(achievement.id))
    .map((achievement) => ({ ...achievement, timestamp: now }));

  if (fresh.length) {
    statsStore.setState({
      achievements: [...unlocked, ...fresh.map((achievement) => achievement.id)],
      achievementTimestamps: {
        ...achievementTimestamps,
        ...Object.fromEntries(fresh.map((achievement) => [achievement.id, now])),
      },
    });
  }

  return fresh;
}

export const achievementText = (id: string) => {
  return {
    name: t(`stats.achievements.${id}.name` as TranslationKey),
    description: t(`stats.achievements.${id}.description` as TranslationKey),
  };
};
