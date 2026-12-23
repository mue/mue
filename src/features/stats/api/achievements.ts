import { t, type TranslationKey } from '@/lib/i18n';
import { getSetting, setSetting, type StatsData } from '@/lib/settings';
import data from '@/features/stats/achievements.json';

export type Achievement = { id: string; condition: { type: string; amount: number } };
export type CheckedAchievement = Achievement & { achieved: boolean; timestamp?: number };

export const achievements = data as Achievement[];

function isMet({ condition }: Achievement, stats: StatsData) {
  if (condition.type === 'tabsOpened') return (stats['tabs-opened'] ?? 0) >= condition.amount;
  if (condition.type === 'addonInstall') {
    const marketplace = stats.marketplace;
    return typeof marketplace === 'object' && (marketplace.install ?? 0) >= condition.amount;
  }
  return false;
}

export function checkAchievements(stats: StatsData): CheckedAchievement[] {
  const unlocked = getSetting('achievements');
  const timestamps = getSetting('achievementTimestamps');
  return achievements.map((achievement) => ({
    ...achievement,
    achieved: unlocked.includes(achievement.id) || isMet(achievement, stats),
    timestamp: timestamps[achievement.id],
  }));
}

export function newAchievements(stats: StatsData) {
  const unlocked = getSetting('achievements');
  const now = Date.now();
  const fresh = checkAchievements(stats)
    .filter((achievement) => achievement.achieved && !unlocked.includes(achievement.id))
    .map((achievement) => ({ ...achievement, timestamp: now }));

  setSetting('achievements', [...unlocked, ...fresh.map((achievement) => achievement.id)]);
  setSetting('achievementTimestamps', {
    ...getSetting('achievementTimestamps'),
    ...Object.fromEntries(fresh.map((achievement) => [achievement.id, now])),
  });
  return fresh;
}

export const achievementText = (id: string) => ({
  name: t(`stats.achievements.${id}.name` as TranslationKey),
  description: t(`stats.achievements.${id}.description` as TranslationKey),
});
