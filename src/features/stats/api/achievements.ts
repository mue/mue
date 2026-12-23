import { t, type TranslationKey } from '@/lib/i18n';

import data from '@/features/stats/achievements.json';
import { statsStore, type StatsData } from '@/features/stats/api/store';

type Achievement = { id: string; condition: { type: string; amount: number } };
export type CheckedAchievement = Achievement & { achieved: boolean; timestamp?: number };

const achievements = data as Achievement[];

function isMet({ condition }: Achievement, stats: StatsData) {
  if (condition.type === 'tabsOpened') {
    return (stats['tabs-opened'] ?? 0) >= condition.amount;
  }

  if (condition.type === 'addonInstall') {
    const marketplace = stats.marketplace;

    return typeof marketplace === 'object' && (marketplace.install ?? 0) >= condition.amount;
  }

  return false;
}

export function checkAchievements(stats: StatsData): CheckedAchievement[] {
  const { achievements: unlocked, achievementTimestamps: timestamps } = statsStore.getState();

  return achievements.map((achievement) => ({
    ...achievement,
    achieved: unlocked.includes(achievement.id) || isMet(achievement, stats),
    timestamp: timestamps[achievement.id],
  }));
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
