import variables from '@/config/variables';
import { getSetting, setSetting, type StatsData } from '@/lib/settings';
import data from '@/features/stats/achievements.json';

export type Achievement = { id: string; condition: { type: string; amount: number } };
export type CheckedAchievement = Achievement & { achieved: boolean; timestamp?: number };
type Translations = Record<string, { name: string; description: string }>;

export const achievements = data as Achievement[];

const loaders = import.meta.glob<{ default: Translations }>(
  '../../../i18n/locales/achievements/*.json',
);
const loaded: Record<string, Translations> = {};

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

async function loadTranslations(locale: string): Promise<Translations> {
  if (loaded[locale]) return loaded[locale];
  const key = Object.keys(loaders).find((path) => path.endsWith(`/${locale}.json`));
  if (!key) {
    if (locale === 'en_GB') {
      console.error('Achievement translation en_GB not found, returning empty object');
      return (loaded[locale] = {});
    }
    console.warn(`Achievement translation not found for: ${locale}, falling back to en_GB`);
    return loadTranslations('en_GB');
  }
  try {
    return (loaded[locale] = (await loaders[key]!()).default);
  } catch (error) {
    console.error(`Error loading achievement translation for ${locale}:`, error);
    return {};
  }
}

export async function getLocalisedAchievementData(id: string) {
  const locale = variables.languagecode || getSetting('language') || 'en_GB';
  const localised =
    (await loadTranslations(locale))[id] ??
    (locale !== 'en_GB' ? (await loadTranslations('en_GB'))[id] : undefined);
  return localised ?? { name: id, description: '' };
}
